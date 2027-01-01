/**
 * A scrollbar along one axis (`ScrollBarController`), drawn from props.
 *
 * It does not call `useScrollController`: a container is only available from a callback ref, so a
 * second controller here would diverge from the caller's (`ScrollArea` needs one for its content).
 * The caller owns the controller and passes its values down.
 */
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { forwardRef, ForwardRefExoticComponent, RefAttributes } from 'react';

import { Box, BoxLayout } from './Box';
import { VariantCascadeProvider } from './cascade';
import { useHoldToRepeat } from './hooks/useHoldToRepeat';
import { useResolvedVariant } from './hooks/useResolvedVariant';
import { ScrollbarPartProps, ScrollbarTrackProps } from './scrollbarParts';

export interface ScrollbarProps {
    trackRef: (node: PixiContainer | null) => void;
    thumbSize: number;
    thumbOffset: number;
    scrollable: boolean;
    onTrackPointerDown: (event: FederatedPointerEvent) => void;
    onThumbPointerDown: (event: FederatedPointerEvent) => void;
    stepBackward: () => void;
    stepForward: () => void;
    variant?: string;
    defaultVariant?: string;
    tintColor?: string;
    /** The track's own colour; `tintColor` is the lift's. */
    trackTintColor?: string;
    /**
     * What happens once the content fits. `true` (the default) removes the scrollbar; `false` keeps
     * it disabled, lift filling the track and no input, as a layout's own `scrollbar_*` window
     * stays.
     */
    hideWhenDisabled?: boolean;
    layout?: BoxLayout;
}

type Part<P> = ForwardRefExoticComponent<P & RefAttributes<PixiContainer>>;

export interface ScrollbarParts {
    /** The arrow that steps back (up / left) and the one that steps forward (down / right). */
    backward: Part<ScrollbarPartProps>;
    forward: Part<ScrollbarPartProps>;
    track: Part<ScrollbarTrackProps>;
    lift: Part<ScrollbarPartProps>;
}

/** A scrollbar along one axis: an arrow, the track with its lift, the other arrow. */
export const createScrollbar = (displayName: string, cascadeKey: string, axis: 'vertical' | 'horizontal', { backward: Backward, forward: Forward, track: Track, lift: Lift }: ScrollbarParts): Part<ScrollbarProps> => {
    const vertical = axis === 'vertical';

    const Component = forwardRef<PixiContainer, ScrollbarProps>(
        (
            { trackRef, thumbSize, thumbOffset, scrollable, onTrackPointerDown, onThumbPointerDown, stepBackward, stepForward, variant, defaultVariant, tintColor, trackTintColor, hideWhenDisabled = true, layout },
            ref,
        ) => {
            const { resolvedVariant, ownCascade } = useResolvedVariant(cascadeKey, variant, defaultVariant);
            const holdBackward = useHoldToRepeat(stepBackward);
            const holdForward = useHoldToRepeat(stepForward);
            const disabled = !scrollable;

            if (disabled && hideWhenDisabled) return null;

            // Disabled, the lift fills the track; otherwise it is `thumbSize` long at `thumbOffset`.
            const liftLayout: BoxLayout = vertical
                ? { left: 0, width: '100%', top: disabled ? 0 : thumbOffset, height: disabled ? '100%' : thumbSize }
                : { top: 0, height: '100%', left: disabled ? 0 : thumbOffset, width: disabled ? '100%' : thumbSize };

            return (
                <Box
                    ref={ref}
                    layout={{ flexDirection: vertical ? 'column' : 'row', alignItems: 'stretch', ...layout }}
                >
                    <VariantCascadeProvider map={ownCascade}>
                        <Backward
                            defaultVariant={resolvedVariant}
                            disabled={disabled}
                            layout={{ flexShrink: 0 }}
                            onPointerDown={holdBackward.onPointerDown}
                            onPointerUp={holdBackward.onPointerUp}
                            onPointerUpOutside={holdBackward.onPointerUpOutside}
                        />
                        <Track
                            ref={node => trackRef(node)}
                            defaultVariant={resolvedVariant}
                            tintColor={trackTintColor}
                            disabled={disabled}
                            // `relative_*_scale_fixed` across: in a rect wider than its art the track stays as wide as the arrows.
                            layout={{ alignSelf: 'flex-start' }}
                            onPointerDown={onTrackPointerDown}
                        >
                            {/*
                             * `thumbSize` can briefly read 0 just after becoming scrollable, as the
                             * track's layout settles a tick later. A `NineSliceSprite` mounted at
                             * zero size never recovers, so skip that render.
                             */}
                            {(disabled || (thumbSize > 0)) && (
                                <Lift
                                    // A new lift when it is disabled or enabled: the two are drawn and sized differently.
                                    key={disabled ? 'disabled' : 'thumb'}
                                    defaultVariant={resolvedVariant}
                                    tintColor={tintColor}
                                    disabled={disabled}
                                    layout={liftLayout}
                                    onPointerDown={disabled ? undefined : onThumbPointerDown}
                                />
                            )}
                        </Track>
                        <Forward
                            defaultVariant={resolvedVariant}
                            disabled={disabled}
                            layout={{ flexShrink: 0 }}
                            onPointerDown={holdForward.onPointerDown}
                            onPointerUp={holdForward.onPointerUp}
                            onPointerUpOutside={holdForward.onPointerUpOutside}
                        />
                    </VariantCascadeProvider>
                </Box>
            );
        },
    );

    Component.displayName = displayName;

    return Component;
};
