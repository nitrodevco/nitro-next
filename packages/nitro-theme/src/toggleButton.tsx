import { Container as PixiContainer } from 'pixi.js';
import { forwardRef, ForwardRefExoticComponent, ReactNode, RefAttributes } from 'react';

import { Box, BoxLayout } from './Box';
import { VariantCascadeProvider } from './cascade';
import { useThemeVariant } from './hooks/useThemeVariant';
import { BackgroundLayer } from './layer/BackgroundLayer';
import { expandSides } from './utils/expandSides';
import { ThemeProps, ThemeWithStatesVariant } from './utils/ThemeVariant';
import { wrapTextChildren } from './utils/wrapTextChildren';

export interface ToggleButtonProps extends ThemeProps<ThemeWithStatesVariant> {
    disabled?: boolean;
    selected?: boolean;
    /** The opacity of the art and label alike, clamped to 0..1 as `WindowController.blend` does. */
    alpha?: number;
    children?: ReactNode;
}

/**
 * A checkbox or radio button: the state's box art top left with the label beside it. The two differ
 * only in skin, so each is this component with its own cascade key.
 */
export const createToggleButton = (displayName: string, cascadeKey: string): ForwardRefExoticComponent<ToggleButtonProps & RefAttributes<PixiContainer>> => {
    const Component = forwardRef<PixiContainer, ToggleButtonProps>(
        ({
            variant,
            defaultVariant,
            tooltip,
            tooltipDelay,
            layout,
            tintColor,
            textStyle,
            textColor,
            visible,
            disabled,
            selected,
            alpha,
            children,
            onPointerOver,
            onPointerOut,
            onPointerDown,
            onPointerUp,
            onPointerUpOutside,
            onPointerTap,
        }, ref) => {
            const { ownCascade, config, handlers, resolvedLayer, resolvedOverlay, resolvedTint, resolvedTextStyle, resolvedTextColor } = useThemeVariant<ThemeWithStatesVariant>({
                cascadeKey,
                variant,
                defaultVariant,
                tooltip,
                tooltipDelay,
                tintColor,
                textStyle,
                textColor,
                disabled,
                selected,
                onPointerOver,
                onPointerOut,
                onPointerDown,
                onPointerUp,
                onPointerUpOutside,
                onPointerTap,
            });

            // The skin's entities are `fixed`: copied at their own size from the top left, never
            // stretched.
            const skinLayout: BoxLayout = { position: 'absolute', left: 0, top: 0, width: config.layout?.width, height: config.layout?.height };

            return (
                <Box
                    ref={ref}
                    visible={visible}
                    alpha={(alpha === undefined) ? undefined : Math.min(1, Math.max(0, alpha))}
                    layout={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        ...expandSides(config.layout),
                        ...expandSides(layout),
                    }}
                    {...handlers}
                >
                    <BackgroundLayer
                        layer={resolvedLayer}
                        tintColor={resolvedTint}
                        layout={skinLayout}
                    />
                    <BackgroundLayer
                        layer={resolvedOverlay}
                        layout={skinLayout}
                    />
                    <VariantCascadeProvider map={ownCascade}>
                        {wrapTextChildren(children, { textStyle: resolvedTextStyle, textColor: resolvedTextColor })}
                    </VariantCascadeProvider>
                </Box>
            );
        },
    );

    Component.displayName = displayName;

    return Component;
};
