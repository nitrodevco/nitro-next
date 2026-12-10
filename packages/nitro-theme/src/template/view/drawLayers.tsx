import { RenderLayer } from 'pixi.js';
import { ReactNode, useState } from 'react';

import { DrawnIn } from './DrawnIn';
import { DrawSlot } from './DrawSlot';
import { ClipEscapeContext } from './templateViewContext';

/** The key of a clipping window's escape layer among its draw layers, apart from every child slot. */
export const ESCAPE_SLOT = -1;

/** The key of a `split` child's own-context layer among its parent's draw layers. */
const splitSlot = (index: number) => -2 - index;

/** The key of a lifted child's own-context layer, apart from the split ones. */
const liftSlot = (index: number) => -1000000 - index;

const NO_LIFTS: ReadonlyMap<number, number> = new Map();

/** The render layers of one window's children, by the sibling they draw before; made once each. */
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
 * Where a press lands is the window tree's business, not the drawing's: `MouseEventProcessor` takes
 * the windows under the point that process input (`groupParameterFilteredChildrenUnderPoint(point,
 * list, 1)`, in tree order) and tries the last first, so a later sibling takes the press over an
 * earlier one wherever they meet - whichever of them draws on top. Pixi hits in the order it draws,
 * so the children stay in tree order and a child `childDrawOrder` moves under an earlier sibling is
 * only drawn there, through a `RenderLayer` placed before that sibling (which hit testing ignores):
 * `sanction_info_xml`'s `ok_button` draws under `faq_link`'s display object and still takes the
 * press where the link's box covers it.
 *
 * `drawOrder` is the order of `indices` (a subset of the children) as they draw. A moved child that
 * still draws after every child before it in the tree is in place and needs no layer. A `split` one's
 * windows with a context of their own draw at its place in the tree, through a layer of their own
 * (`ClipEscapeContext`) - or through `escape`, the one a clipping ancestor's mask gives, past it.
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

    // A lifted child's windows with a context of their own draw through a layer placed after the
    // last sibling drawn into the context over it (or through `escape`, past a clipping mask).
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

        // A lifted child's own-context windows go through its lift layer, after this split one's place.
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
