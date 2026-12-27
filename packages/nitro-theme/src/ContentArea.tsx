import { Container as PixiContainer } from 'pixi.js';
import { forwardRef, ForwardRefExoticComponent, ReactNode, RefAttributes } from 'react';

import { Box } from './Box';
import { VariantCascadeProvider } from './cascade';
import { useThemeVariant } from './hooks';
import { BackgroundLayer } from './layer';
import { expandSides, ThemeProps, ThemeVariant, wrapTextChildren } from './utils';

/** The Flash `style` ids it draws. */
export type ContentAreaVariant = ThemeVariant;

export interface ContentAreaProps extends ThemeProps<ContentAreaVariant> {
    /** How far above its own box its children are still drawn - the frame's top margin; see `Box`. */
    clipOutset?: readonly [ number, number, number, number ];
    children?: ReactNode;
}

/**
 * A frame's `_CONTENT` container: its skin, if its variant has one, and the frame's children,
 * cropped at the frame's rectangle rather than its own (see `clipOutset`). Never a mouse target.
 */
export const ContentArea: ForwardRefExoticComponent<ContentAreaProps & RefAttributes<PixiContainer>> = forwardRef<PixiContainer, ContentAreaProps>(
    ({ variant, defaultVariant, tooltip, tooltipDelay, layout, tintColor, textStyle, textColor, clipOutset, children }, ref) => {
        const { ownCascade, config, resolvedLayer, resolvedOverlay, resolvedTint, resolvedTextStyle, resolvedTextColor } = useThemeVariant<ContentAreaVariant>({
            cascadeKey: 'contentArea',
            variant,
            defaultVariant,
            tooltip,
            tooltipDelay,
            tintColor,
            textStyle,
            textColor,
        });

        return (
            <Box
                ref={ref}
                // `_CONTENT` is never a mouse target in any frame's window layout: a press over it
                // reaches the window beneath, which for a frame with a zero top margin is the header
                // that drags the window.
                pointerTransparent
                clipOutset={clipOutset}
                zIndex={20}
                /*
                 * The frame's rectangle crops the children, not this box: `clipOutset` is the
                 * frame's margins. `_CONTENT` draws into the frame's buffer
                 * (`use_parent_graphic_context`), so a window's top band at a negative `x` and `y`
                 * is drawn whole.
                 *
                 * Measured: the navigator's `white_background` (`x="-2" y="-5"`) puts white over the
                 * frame's two edge columns on each side just under the title bar, where the frame's
                 * own art is blue and then its dark line, so only content can put white there.
                 * Cropping at this box leaves that dark line showing at the sides and cuts the tabs'
                 * tops; not cropping lets the room settings' `tab_context` at `x="-6"` hang outside
                 * the window. Both were tried.
                 */
                layout={{
                    flexDirection: 'column',
                    flex: 1,
                    overflow: 'hidden',
                    ...expandSides(config.layout),
                    ...expandSides(layout),
                }}
            >
                {resolvedLayer && (
                    <BackgroundLayer
                        layer={resolvedLayer}
                        tintColor={resolvedTint}
                    />
                )}
                {resolvedOverlay && <BackgroundLayer layer={resolvedOverlay} />}
                <VariantCascadeProvider map={ownCascade}>
                    {wrapTextChildren(children, { textStyle: resolvedTextStyle, textColor: resolvedTextColor })}
                </VariantCascadeProvider>
            </Box>
        );
    },
);

ContentArea.displayName = 'ContentArea';
