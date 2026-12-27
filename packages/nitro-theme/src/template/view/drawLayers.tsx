import { RenderLayer } from 'pixi.js';
import { ReactNode, useState } from 'react';

import { DrawnIn } from './DrawnIn';
import { DrawSlot } from './DrawSlot';
import { ClipEscapeContext } from './templateViewContext';

/** Apart from every child slot. */
export const ESCAPE_SLOT = -1;

/** The key of a `split` child's own-context layer among its parent's draw layers. */
const splitSlot = (index: number) => -2 - index;

/** The key of a lifted child's own-context layer, apart from the split ones. */
const liftSlot = (index: number) => -1000000 - index;

const NO_LIFTS: ReadonlyMap<number, number> = new Map();

/** Keyed by the sibling they draw before; made once each. */
export const useDrawLayers = () => {
    const [ layers ] = useState(() => new Map<number, RenderLayer>());

    return (slot: number) => {
        let layer = layers.get(slot);

        if (!layer) {
            layer = new RenderLayer();
            layers.set(slot, layer);
        }

        return layer;
    };
};

/**
 * Presses follow tree order, not drawing: `MouseEventProcessor` tries the last window under the
 * point first, so a later sibling wins over an earlier one whichever draws on top. Pixi hits in draw
 * order, so children stay in tree order and one `childDrawOrder` moves under an earlier sibling is
 * only drawn there, through a `RenderLayer` placed before it (ignored by hit testing).
 * `sanction_info_xml`'s `ok_button` draws under `faq_link` and still takes the press.
 *
 * `drawOrder` is the order `indices` (a subset of the children) draw in. A moved child still drawn
 * after all earlier ones needs no layer. A `split` child's own-context windows draw at its tree
 * place through their own layer (`ClipEscapeContext`), or through a clipping ancestor's `escape`.
 */
export const treeOrderedChildren = (drawOrder: number[], moved: Set<number>, views: Map<number, ReactNode>, layers: (slot: number) => RenderLayer, split: Set<number>, escape: RenderLayer | undefined, lifted: ReadonlyMap<number, number> = NO_LIFTS): ReactNode[] => {
    const slots = new Map<number, number[]>();
    const relayered = new Map<number, number>();

    drawOrder.forEach((index, position) => {
        if (!moved.has(index)) return;

        const next = drawOrder.slice(position + 1).find(later => !moved.has(later));

        if ((next === undefined) || (next > index)) return;

        slots.set(next, [ ...(slots.get(next) ?? []), index ]);
        relayered.set(index, next);
    });

    const liftedHere = [ ...lifted ].filter(([ index, after ]) => drawOrder.includes(index) && drawOrder.includes(after));

    if (!relayered.size && !liftedHere.length) return drawOrder.map(index => views.get(index));

    // A lifted child's own-context windows draw through a layer after the last sibling drawn over
    // it, or through `escape`.
    const liftLayers = new Map(liftedHere.map(([ index ]) => [ index, escape ?? layers(liftSlot(index)) ]));
    const liftSlots = new Map<number, number[]>();

    if (!escape) liftedHere.forEach(([ index, after ]) => liftSlots.set(after, [ ...(liftSlots.get(after) ?? []), index ]));

    const viewOf = (index: number) => {
        const layer = liftLayers.get(index);

        return layer
            ? (
                    <ClipEscapeContext.Provider
                        key={`lifted:${index}`}
                        value={layer}
                    >
                        {views.get(index)}
                    </ClipEscapeContext.Provider>
                )
            : views.get(index);
    };
    const out: ReactNode[] = [];
    const pushLiftSlots = (after: number) => liftSlots.get(after)?.forEach(index => out.push(
        <DrawSlot
            key={`lift-slot:${index}`}
            layer={layers(liftSlot(index))}
        />,
    ));

    for (const index of [ ...drawOrder ].sort((a, b) => a - b)) {
        if (slots.has(index)) {
            out.push(
                <DrawSlot
                    key={`draw-slot:${index}`}
                    layer={layers(index)}
                />,
            );
        }

        const slot = relayered.get(index);

        if (slot === undefined) {
            out.push(viewOf(index));
            pushLiftSlots(index);
            continue;
        }

        // A lifted child's go through its lift layer instead.
        const ownContexts = (split.has(index) && !liftLayers.has(index)) ? (escape ?? layers(splitSlot(index))) : undefined;

        out.push(
            <DrawnIn
                key={`drawn-in:${index}`}
                layer={layers(slot)}
            >
                {ownContexts ? <ClipEscapeContext.Provider value={ownContexts}>{views.get(index)}</ClipEscapeContext.Provider> : viewOf(index)}
            </DrawnIn>,
        );

        if (ownContexts && !escape) {
            out.push(
                <DrawSlot
                    key={`split-slot:${index}`}
                    layer={ownContexts}
                />,
            );
        }

        pushLiftSlots(index);
    }

    return out;
};
