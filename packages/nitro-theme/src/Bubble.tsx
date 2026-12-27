/**
 * The Flash `bubble` window (`BubbleController`), with a pointer for its `direction`. Two shapes, by
 * what the caller gives:
 * - with `margins` or `pointerOffset` (what a layout port passes) it is the Flash window: the box is
 *   the window's rect, with the body, pointer and content placed inside it as in Flash;
 * - without either it is the body alone, sized by its content, with the pointer appended outside it
 *   in flow.
 *
 * Only styles 0 and 7 have `bubble` rows and art. Layouts also ask for 1, 5 and 100, which Flash
 * draws as style 0, and so do we (skin, window layout and pointers). The text style still follows
 * the id asked for (`themeDefaultTextStyle`), as Flash picks the theme from the window's own style.
 */
import { Container as PixiContainer } from 'pixi.js';
import { forwardRef, ForwardRefExoticComponent, ReactNode, RefAttributes, useState } from 'react';

import { Box, BoxLayout } from './Box';
import { BubblePointer } from './BubblePointer';
import { VariantCascadeProvider } from './cascade';
import { useLayoutSize, useThemeVariant } from './hooks';
import { BackgroundLayer } from './layer';
import { expandSides, ThemeProps, ThemeVariant, wrapTextChildren } from './utils';

export type PointerDirection = 'up' | 'down' | 'left' | 'right';

export type BubbleVariant = ThemeVariant;

const POINTER_FLEX_DIRECTION: Record<PointerDirection, 'row' | 'row-reverse' | 'column' | 'column-reverse'> = {
    down: 'column',
    up: 'column-reverse',
    left: 'row-reverse',
    right: 'row',
};

/** How a pointer follows its bubble's size on one axis: the `relative_*_scale_*` param of its template row. */
type PointerScale = 'fixed' | 'move' | 'center';

interface PointerTemplate {
    x: number;
    y: number;
    width: number;
    height: number;
    horizontal: PointerScale;
    vertical: PointerScale;
}

interface BubbleWindowLayout {
    /** The template's own size - what a `move` child keeps its distance to. */
    width: number;
    height: number;
    /** The `content_area`'s insets (`FrameController.margins`): left, top, right, bottom. */
    margins: readonly [ number, number, number, number ];
    pointers: Record<PointerDirection, PointerTemplate>;
}

/**
 * The pointer rows (params 208 = centre / fixed, 1232 = centre / move, 3088 = fixed / centre, 3152 =
 * move / centre, each with 16) and the `content_area` of each style, from
 * `habbo_window_layout_bubble_xml` and `habbo_window_layout_bubble_7_xml`. Both skins keep a
 * transparent border around the body (6px in from every edge), so the art covers the whole rect.
 */
const BUBBLE_WINDOW_LAYOUTS: Record<'0' | '7', BubbleWindowLayout> = {
    0: {
        width: 21,
        height: 21,
        margins: [ 8, 8, 8, 8 ],
        pointers: {
            up: { x: 4, y: 0, width: 13, height: 9, horizontal: 'center', vertical: 'fixed' },
            down: { x: 4, y: 12, width: 13, height: 9, horizontal: 'center', vertical: 'move' },
            left: { x: 0, y: 4, width: 8, height: 13, horizontal: 'fixed', vertical: 'center' },
            right: { x: 13, y: 4, width: 8, height: 13, horizontal: 'move', vertical: 'center' },
        },
    },
    7: {
        width: 23,
        height: 23,
        margins: [ 8, 8, 10, 10 ],
        pointers: {
            up: { x: 4, y: -2, width: 16, height: 10, horizontal: 'center', vertical: 'fixed' },
            down: { x: 4, y: 14, width: 16, height: 11, horizontal: 'center', vertical: 'move' },
            left: { x: -2, y: 4, width: 11, height: 18, horizontal: 'fixed', vertical: 'center' },
            right: { x: 14, y: 4, width: 11, height: 18, horizontal: 'move', vertical: 'center' },
        },
    },
};

/**
 * One axis of a pointer's place, as Flash scales it: `move` keeps its distance to the far edge,
 * `center` is `floor(parent / 2) - floor(size / 2)`, or 0 when the pointer is larger than its bubble
 * (param 16). Only `pointerOffset` needs this; otherwise `pointerLayout` places the pointer without
 * knowing the bubble's size.
 */
const placePointerAxis = (scale: PointerScale, position: number, size: number, parent: number, template: number): number => {
    if (scale === 'move') return position + (parent - template);

    if (scale === 'center') return (parent < size) ? 0 : (Math.floor(parent / 2) - Math.floor(size / 2));

    return position;
};

/**
 * How far a pointer in flow (no `margins`, no `pointerOffset`) reaches back over its bubble: the
 * part of its pointer row inside the window's rect, so it sits on the body where the window layout
 * puts it. Both skins keep a 6px transparent border, so style 0's down pointer reaches 9 back, 3 of
 * them over the body.
 */
const pointerOverlap = (pointer: PointerDirection, windowLayout: BubbleWindowLayout): BoxLayout => {
    const template = windowLayout.pointers[pointer];
    const none = { marginLeft: 0, marginTop: 0, marginRight: 0, marginBottom: 0 };

    switch (pointer) {
        case 'down': return { ...none, marginTop: template.y - windowLayout.height };
        case 'up': return { ...none, marginBottom: -(template.y + template.height) };
        case 'left': return { ...none, marginRight: -(template.x + template.width) };
        case 'right': return { ...none, marginLeft: template.x - windowLayout.width };
    }
};

/**
 * Where the pointer sits, as insets Yoga resolves on the first pass: `fixed` is its distance to the
 * near edge, `move` its distance to the far one (`template - position - size`), and the `center`
 * axis is a box spanning that axis with the pointer centred in it. This needs no measured size,
 * which is 0 until something reports one. (A bubble narrower than its pointer centres it, where
 * Flash puts it flush left; the client draws no such bubble.)
 */
const pointerLayout = (template: PointerTemplate, windowLayout: BubbleWindowLayout): BoxLayout => {
    const horizontal = (template.horizontal === 'fixed')
        ? { left: template.x }
        : (template.horizontal === 'move') ? { right: windowLayout.width - template.x - template.width } : null;
    const vertical = (template.vertical === 'fixed')
        ? { top: template.y }
        : (template.vertical === 'move') ? { bottom: windowLayout.height - template.y - template.height } : null;

    return {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
        ...(horizontal ?? { left: 0, right: 0, flexDirection: 'row' }),
        ...(vertical ?? { top: 0, bottom: 0, flexDirection: 'column' }),
    };
};

export interface BubbleProps extends ThemeProps<BubbleVariant> {
    usePointer?: boolean;
    pointer?: PointerDirection;
    /** The Flash window `blend`: a bubble draws into its own graphic context, so this is the opacity of the whole bubble, children included. */
    alpha?: number;
    /**
     * The content margins (left, top, right, bottom). Given these or `pointerOffset`, the bubble is
     * the Flash window: its box is the window's rect, and the children sit in a content box at
     * `left, top`, sized `width - left - right` x `height - top - bottom`. With `pointerOffset`
     * alone they are the style's `content_area` (8, 8, 8, 8 for style 0; 8, 8, 10, 10 for style 7).
     */
    margins?: readonly [ number, number, number, number ];
    /**
     * When non-zero, the pointer's left edge (up/down) is at `int(width / 2 + offset)`, or its top
     * edge (left/right) at `int(height / 2 + offset)`. At 0 it stays where its template row centres
     * it.
     */
    pointerOffset?: number;
    children?: ReactNode;
}

export const Bubble: ForwardRefExoticComponent<BubbleProps & RefAttributes<PixiContainer>> = forwardRef<PixiContainer, BubbleProps>(
    ({ variant, defaultVariant, tooltip, layout, tintColor, textStyle, textColor, visible, usePointer = true, pointer = 'down', alpha, margins, pointerOffset, children, onPointerOver, onPointerOut, onPointerDown, onPointerUp, onPointerUpOutside, onPointerTap }, ref) => {
        const { resolvedVariant, ownCascade, config, handlers, resolvedLayer, resolvedTint, resolvedTextStyle, resolvedTextColor } = useThemeVariant<BubbleVariant>({
            cascadeKey: 'bubble',
            variant,
            defaultVariant,
            tooltip,
            tintColor,
            textStyle,
            textColor,
            onPointerOver,
            onPointerOut,
            onPointerDown,
            onPointerUp,
            onPointerUpOutside,
            onPointerTap,
        });
        const [ host, setHost ] = useState<PixiContainer | null>(null);
        const measured = useLayoutSize(host);
        const windowLayout = BUBBLE_WINDOW_LAYOUTS[(String(resolvedVariant) === '7') ? '7' : '0'];

        if ((margins === undefined) && (pointerOffset === undefined)) {
            return (
                <Box
                    alpha={alpha}
                    layout={{ flexDirection: POINTER_FLEX_DIRECTION[pointer], alignItems: 'center' }}
                    {...handlers}
                >
                    <Box
                        ref={ref}
                        visible={visible}
                        layout={{ ...expandSides(config.layout), ...expandSides(layout) }}
                    >
                        <BackgroundLayer
                            layer={resolvedLayer}
                            tintColor={resolvedTint}
                        />
                        <VariantCascadeProvider map={ownCascade}>
                            {wrapTextChildren(children, { textStyle: resolvedTextStyle, textColor: resolvedTextColor })}
                        </VariantCascadeProvider>
                    </Box>
                    <VariantCascadeProvider map={ownCascade}>
                        {usePointer && (
                            <BubblePointer
                                direction={pointer}
                                tintColor={resolvedTint}
                                layout={pointerOverlap(pointer, windowLayout)}
                            />
                        )}
                    </VariantCascadeProvider>
                </Box>
            );
        }

        const [ left, top, right, bottom ] = margins ?? windowLayout.margins;
        const template = windowLayout.pointers[pointer];
        let pointerPlacement = pointerLayout(template, windowLayout);

        // `pointerOffset` is the one placement measured from the bubble's own size: a size the
        // layout states is known before Yoga runs, one it works out is read back.
        if (pointerOffset) {
            const width = (typeof layout?.width === 'number') ? layout.width : measured.width;
            const height = (typeof layout?.height === 'number') ? layout.height : measured.height;
            const pointerX = ((pointer === 'up') || (pointer === 'down'))
                ? Math.trunc((width / 2) + pointerOffset)
                : placePointerAxis(template.horizontal, template.x, template.width, width, windowLayout.width);
            const pointerY = ((pointer === 'up') || (pointer === 'down'))
                ? placePointerAxis(template.vertical, template.y, template.height, height, windowLayout.height)
                : Math.trunc((height / 2) + pointerOffset);

            pointerPlacement = { position: 'absolute', left: pointerX, top: pointerY };
        }

        return (
            <Box
                ref={(node: PixiContainer | null) => {
                    setHost(node);

                    if (typeof ref === 'function') ref(node);
                    else if (ref) ref.current = node;
                }}
                visible={visible}
                alpha={alpha}
                layout={layout ?? {}}
                {...handlers}
            >
                {/*
                 * The body is placed by insets, not a measured size: a bubble whose layout states no
                 * size (the name bubble, sized by its text) drew a 0x0 body until something reported
                 * one, leaving all pointer. The insets go on a plain container that the skin fills:
                 * `@pixi/layout` sizes a leaf `intrinsic`, so insets on the nine-slice itself leave
                 * it at its texture's size.
                 */}
                <Box
                    // Art, like the layer it holds: it answers no press of its own.
                    pointerTransparent
                    layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
                >
                    <BackgroundLayer
                        layer={resolvedLayer}
                        tintColor={resolvedTint}
                    />
                </Box>
                <VariantCascadeProvider map={ownCascade}>
                    {usePointer && (
                        <Box
                            pointerTransparent
                            layout={pointerPlacement}
                        >
                            <BubblePointer
                                direction={pointer}
                                tintColor={resolvedTint}
                                layout={{ width: template.width, height: template.height, flexShrink: 0, marginLeft: 0, marginTop: 0, marginRight: 0, marginBottom: 0 }}
                            />
                        </Box>
                    )}
                    <Box layout={{ position: 'absolute', left, top, right, bottom }}>
                        {wrapTextChildren(children, { textStyle: resolvedTextStyle, textColor: resolvedTextColor })}
                    </Box>
                </VariantCascadeProvider>
            </Box>
        );
    },
);

Bubble.displayName = 'Bubble';
