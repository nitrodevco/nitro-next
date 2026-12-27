import { Container as PixiContainer } from 'pixi.js';
import { forwardRef, ForwardRefExoticComponent, ReactNode, RefAttributes } from 'react';

import { Box } from './Box';
import { VariantCascadeProvider } from './cascade';
import { dynamicStyleBoxProps, useDynamicStyleEffect } from './dynamicstyle';
import { useThemeVariant } from './hooks';
import { BackgroundLayer, ColorLayer, isSingleNodeLayer, leafBoxLayout, ShadowLayer } from './layer';
import { DynamicStyleRole, expandSides, FillLayout, ThemeProps, ThemeVariant, wrapTextChildren } from './utils';

/**
 * A border skin. `colorize: false` on `ThemeBase` marks a skin the client draws untinted (every
 * entity is `colorize="false"` in its skin XML), so the window's `color` has no effect on it.
 */
export type BorderVariant = ThemeVariant;

export interface BorderProps extends ThemeProps<BorderVariant> {
    /**
     * The window's `blend`: the opacity the skin is composited at over what lies behind it, so `0.3`
     * is 30% skin and 70% the parent's background. Children are not dimmed, as nearly every layout
     * border uses the parent graphic context (`params` bit 16). See `ownGraphicContext` for the
     * borders that do not.
     */
    blend?: number;
    /**
     * The border's `params` lack bit 16, so it has its own graphic context, and `blend` fades the
     * whole subtree, text included. `room_tools_toolbar`'s `window_bg` and `room_tools_history`'s
     * border are the two we draw; without this their labels come out at full strength, visibly
     * whiter than Flash's.
     */
    ownGraphicContext?: boolean;
    /**
     * A fill behind the skin: the window's `color`, when its alpha byte is not 0. Most layout
     * colours have none (`0x0666666`), but `0xffa1a19b` (the catalogue's item highlight borders)
     * paints an opaque square that shows through the skin's transparent corners. `backgroundAlpha`
     * is that byte, when it isn't `ff`.
     */
    backgroundColor?: string;
    backgroundAlpha?: number;
    /**
     * A `#icon` / `#bg` tag under a `dynamic_style` host: the host's child rule moves, recolours and
     * fades the border with everything in it. As for a `Region`, a container takes the rule's
     * offset, multiply and alpha; the etching and the additive brightening are drawn only for a
     * bitmap.
     */
    dynamicRole?: DynamicStyleRole;
    children?: ReactNode;
}

/**
 * `tintColor` is a straight RGB multiply on each `colorize` skin piece. `blend` is the alpha of the
 * finished skin: neither pre-darkens or washes the art, and what shows through a translucent border
 * is the parent, not white.
 */
export const Border: ForwardRefExoticComponent<BorderProps & RefAttributes<PixiContainer>> = forwardRef<PixiContainer, BorderProps>(
    ({ variant, defaultVariant, tooltip, tooltipDelay, layout, tintColor, tintMode, textStyle, textColor, visible, dropShadow, blend, ownGraphicContext, backgroundColor, backgroundAlpha, dynamicRole, children, onPointerOver, onPointerOut, onPointerDown, onPointerUp, onPointerUpOutside, onPointerTap }, ref) => {
        const { ownCascade, config, handlers, resolvedLayer, resolvedPlain, resolvedOverlay, resolvedTint, resolvedTextStyle, resolvedTextColor } = useThemeVariant<BorderVariant>({
            cascadeKey: 'border',
            variant,
            defaultVariant,
            tooltip,
            tooltipDelay,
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
        const resolvedTintMode = tintMode ?? config.tintMode;
        const roleEffect = useDynamicStyleEffect(dynamicRole);
        const boxLayout = { ...expandSides(config.layout), ...expandSides(layout) };
        // A skin drawn as one display object, with no fill or overlay, takes `blend` itself, with no
        // container around it. With no children and nothing interacting with it, the border is that
        // object. This is decided by what the call site passes, not by what the children render to:
        // a node that changes kind while mounted is not laid out again.
        const alone = isSingleNodeLayer(resolvedLayer) && !backgroundColor && !resolvedOverlay;
        const interactive = !!tooltip || !!dynamicRole || !!(onPointerOver || onPointerOut || onPointerDown || onPointerUp || onPointerUpOutside || onPointerTap);

        if (alone && !interactive && !dropShadow && (children === undefined)) {
            return (
                <BackgroundLayer
                    ref={ref}
                    layer={resolvedLayer}
                    tintColor={resolvedTint}
                    tintMode={resolvedTintMode}
                    alpha={blend}
                    visible={visible}
                    layout={leafBoxLayout(boxLayout)}
                />
            );
        }

        const skinBlend = (blend !== undefined) && !ownGraphicContext ? blend : undefined;
        // The fill is part of the skin buffer, so it blends with it.
        const skin = (
            <>
                {backgroundColor && (
                    <ColorLayer
                        color={backgroundColor}
                        alpha={backgroundAlpha}
                    />
                )}
                <BackgroundLayer
                    layer={resolvedLayer}
                    tintColor={resolvedTint}
                    tintMode={resolvedTintMode}
                    alpha={alone ? skinBlend : undefined}
                />
                <BackgroundLayer layer={resolvedOverlay} />
            </>
        );

        return (
            <Box
                ref={ref}
                visible={visible}
                layout={boxLayout}
                {...dynamicStyleBoxProps(roleEffect, ownGraphicContext ? blend : undefined)}
                {...handlers}
            >
                {/* The skin's own silhouette, as a `Frame` casts it - a `Region`'s would be a square box. Not faded by `blend`. */}
                {dropShadow && (
                    <ShadowLayer
                        {...dropShadow}
                        layer={resolvedLayer}
                        plain={resolvedPlain}
                    />
                )}
                {((skinBlend === undefined) || alone)
                    ? skin
                    : (
                            // A skin of several objects at `blend`, as one group. Children stay outside it.
                            <Box
                                layout={FillLayout}
                                alpha={skinBlend}
                                eventMode="none"
                            >
                                {skin}
                            </Box>
                        )}
                <VariantCascadeProvider map={ownCascade}>
                    {wrapTextChildren(children, { textStyle: resolvedTextStyle, textColor: resolvedTextColor })}
                </VariantCascadeProvider>
            </Box>
        );
    },
);

Border.displayName = 'Border';
