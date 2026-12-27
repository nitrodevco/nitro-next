import { Container, Graphics } from 'pixi.js';
import { forwardRef, ForwardRefExoticComponent, JSX, ReactNode, RefAttributes, use, useCallback, useState } from 'react';

import { isTemplateInspecting, noteInspectTarget, TemplateInspectContext, TemplateInspectWindowContext } from './inspect';
import { attachBoxHitArea, cursorForHandlers, FillLayout, resolveEventMode, wrapTextChildren } from './utils';

export type BoxProps = JSX.IntrinsicElements['pixiContainer'] & {
    /**
     * A box that answers no press of its own, like a Flash window without `input_event_processor`.
     * Pixi reports a hit for any container with a `hitArea` under an interactive ancestor, and even
     * a passive one ends the parent's sibling loop, so it swallows the presses of a sibling it
     * covers: a frame's `_CONTENT` with a zero top margin lay over the header and stopped the avatar
     * editor being dragged.
     *
     * Only for a box with no handlers of its own, and only where something else still bounds its
     * children, such as a clipping box's mask, since without a `hitArea` the box no longer does.
     */
    pointerTransparent?: boolean;
    /**
     * How far past its own box the clip reaches (`left, top, right, bottom`, each outwards), for a
     * box whose children are cropped somewhere other than its edges. See `ContentArea`, which needs
     * it on one side only.
     */
    clipOutset?: readonly [ number, number, number, number ];
};

/** The object-shaped half of the `layout` prop's type (it also allows boolean/null shorthand). */
export type BoxLayout = Extract<BoxProps['layout'], object>;

/*
 * Every Box gets `attachBoxHitArea`'s self-tracking hit area. Themed background layers set
 * `eventMode="none"`, so without it a Button's clickable area would be only its label, though its
 * art fills the box.
 *
 * It matters on a passive Box too: Pixi's hit test reports a hit for any container with a `hitArea`
 * under an interactive ancestor, so the box still ends its parent's sibling walk over the area it
 * covers. That bounds its children to its own box; `pointerTransparent` opts out.
 */

/**
 * A Box clips itself, as @pixi/layout clips `overflow` only on its own `LayoutContainer`, not on a
 * plain `pixiContainer`: a filling rectangle Graphics is added as the box's own child and set as its
 * mask. It must be a child, not a sibling, for pixi.js's mask bounds walk.
 */
const clipsOverflow = (layout: BoxProps['layout']): boolean => {
    if (!layout || typeof layout !== 'object') return false;

    const overflow = layout.overflow;

    return overflow === 'hidden' || overflow === 'scroll';
};

/**
 * The flex and positioning primitive that themed components and views are built from: a
 * `pixiContainer` with @pixi/layout's `layout` prop, a hit area that follows its laid-out box, its
 * own clip when its layout names an `overflow`, and loose text children drawn as `ThemeText`.
 */
export const Box: ForwardRefExoticComponent<BoxProps & RefAttributes<Container>> = forwardRef<Container, BoxProps>(
    ({ children, eventMode, cursor, onPointerOver, onPointerOut, onPointerDown, onPointerUp, onPointerUpOutside, onPointerTap, mask, pointerTransparent, clipOutset, ...props }, ref) => {
        const [ overflowMask, setOverflowMask ] = useState<Graphics | null>(null);
        const clips = clipsOverflow(props.layout);
        // The template element this box draws, for the extension inspector (`inspect`): read only while it is on.
        const inspectNode = isTemplateInspecting() ? use(TemplateInspectContext) : undefined;
        const inspectWindow = inspectNode ? use(TemplateInspectWindowContext) : undefined;

        const setRef = useCallback((node: Container | null) => {
            if (node && !pointerTransparent) attachBoxHitArea(node);
            if (node && inspectNode && inspectWindow) noteInspectTarget(node, { node: inspectNode, window: inspectWindow });

            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
        }, [ ref, pointerTransparent, inspectNode, inspectWindow ]);

        const resolvedEventMode = resolveEventMode(eventMode, { onPointerOver, onPointerOut, onPointerDown, onPointerUp, onPointerUpOutside, onPointerTap });

        return (
            <pixiContainer
                ref={setRef}
                eventMode={resolvedEventMode}
                cursor={cursor ?? cursorForHandlers(resolvedEventMode, { onPointerTap })}
                onPointerOver={onPointerOver}
                onPointerOut={onPointerOut}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerUpOutside={onPointerUpOutside}
                onPointerTap={onPointerTap}
                mask={mask ?? (clips ? (overflowMask ?? undefined) : undefined)}
                {...props}
            >
                {clips && !mask && (
                    <pixiGraphics
                        ref={setOverflowMask}
                        eventMode="none"
                        roundPixels
                        // With an outset the mask reaches past the box by it on each side. Its size
                        // is `'auto'` so that Yoga takes it from the insets: left unstated it is the
                        // leaf default `'intrinsic'`, the 1x1 the rectangle draws, and a 1x1 mask
                        // hides everything.
                        layout={clipOutset
                            ? { position: 'absolute', left: -clipOutset[0], top: -clipOutset[1], right: -clipOutset[2], bottom: -clipOutset[3], width: 'auto', height: 'auto' }
                            : FillLayout}
                        draw={(g: Graphics) => { g.clear().rect(0, 0, 1, 1).fill(0xffffff); }}
                    />
                )}
                {wrapTextChildren(children as ReactNode)}
            </pixiContainer>
        );
    },
);

Box.displayName = 'Box';
