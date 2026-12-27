import { useTooltipHandlers } from '../tooltip/useTooltipHandlers';
import { AnyThemeVariant, themeDefaultTextStyle, ThemeOptions, ThemeResult, ThemeVariant, ThemeWithStatesVariant } from '../utils';
import { compose } from '../utils/interaction';
import { themeVariantsOf } from '../utils/themeRegistry';
import { resolveByState, useInteractionState } from './useInteractionState';
import { useResolvedVariant } from './useResolvedVariant';

/**
 * What every theme component draws from: its variant, the skin for its interaction state, tint (none
 * for a `colorize: false` skin), drop shadow, text style and the pointer handlers that track the
 * state and show the tooltip.
 */
export const useThemeVariant = <T extends AnyThemeVariant>({
    cascadeKey,
    variant,
    defaultVariant = '0',
    tintColor,
    textStyle,
    textColor,
    dropShadow,
    tooltip,
    tooltipDelay,
    disabled,
    selected,
    pressed,
    interactive,
    stopsPropagation,
    onPointerOver,
    onPointerOut,
    onPointerDown,
    onPointerUp,
    onPointerUpOutside,
    onPointerTap,
}: ThemeOptions<T>): ThemeResult<T> => {
    const { resolvedVariant, ownCascade } = useResolvedVariant(cascadeKey, variant, defaultVariant);
    // Flash has many more `style` ids than have art here, so a layout's unknown id must fall back to
    // the default variant rather than crash.
    const variants = themeVariantsOf<T>(cascadeKey);
    const config = variants[resolvedVariant] ?? variants[defaultVariant] ?? ({} as T);
    // A tooltip rides on the state's hover. The cursor comes from click handlers alone, so a
    // tooltip-only component does not look clickable.
    const tooltipHandlers = useTooltipHandlers(tooltip, tooltipDelay);
    const { state: pointerState, handlers } = useInteractionState({
        disabled,
        interactive,
        stopsPropagation,
        onPointerDown,
        onPointerUp,
        onPointerUpOutside,
        onPointerTap,
        onPointerOver: compose(tooltipHandlers.onPointerOver, onPointerOver),
        onPointerOut: compose(tooltipHandlers.onPointerOut, onPointerOut),
    });
    const state = (pressed && (pointerState !== 'disabled')) ? 'pressed' : pointerState;

    const statesConfig = config as ThemeWithStatesVariant;
    const layerConfig = config as ThemeVariant;

    const resolvedLayer = statesConfig.states ? resolveByState(statesConfig.states, state, selected) : layerConfig.layer;
    const resolvedOverlay = statesConfig.overlays ? resolveByState(statesConfig.overlays, state, selected) : layerConfig.overlay;
    // The skin's untintable pieces, which no state swaps: one sheet, drawn over the tinted layer.
    const resolvedPlain = layerConfig.plain;
    const resolvedShadow = (dropShadow === false) ? undefined : (dropShadow ?? config.dropShadow);
    // `colorize: false` is a skin the client never tints at all (see `ThemeBase.colorize`), so
    // neither the variant's own tint nor the one a call site passes reaches its art.
    const resolvedTint = (config.colorize === false) ? undefined : (tintColor ?? config.tintColor);
    // A variant with no style of its own takes the theme's default for its window style, not
    // `regular`: the three `ThemeManager` themes differ, and Ubuntu and illumina frames would draw
    // Volter.
    const resolvedTextStyle = textStyle ?? config.textStyle ?? themeDefaultTextStyle(resolvedVariant);
    const resolvedTextColor = textColor ?? config.textColor;

    return { resolvedVariant, ownCascade, config, state, handlers, resolvedLayer, resolvedPlain, resolvedOverlay, resolvedShadow, resolvedTint, resolvedTextStyle, resolvedTextColor };
};
