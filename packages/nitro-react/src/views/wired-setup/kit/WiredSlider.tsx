/**
 * The style's `slider` between a left and a right arrow button, in a row (`SliderPreset`). The
 * slider fills what the two buttons leave; its base bitmap is stretched across it.
 *
 * - The knob sits at `int(referenceWidth * (value - min) / (max - min))`, `referenceWidth` being the
 *   movement area's width minus the knob's.
 * - Dragging the knob moves it freely inside the movement area and reports `round(valueAt(x) / step)
 *   * step`, clamped to `[min, max]`. It is not snapped when let go: it stays where it was dropped
 *   until the value is set from outside.
 * - The arrows step the value by `step` and put the knob where the value is.
 * - A `step` of 0 disables both dragging and the arrows.
 *
 * Controlled: `value` in, `onChange` with every new value out.
 */
import { Container, FederatedPointerEvent } from 'pixi.js';
import { useState } from 'react';

import { useSliderKnobDrag } from '#base/hooks';
import { Box, LayoutImage, ThemeImage, useLatest, useLayoutSize } from '#base/theme';
import { clampSliderValue } from '#base/wired';

import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';
import { useWiredFillLayout } from './useWiredFillLayout';
import { WiredIconButton } from './WiredIconButton';
import { useWiredStyle } from './WiredStyleContext';

export interface WiredSliderProps {
    min: number;
    max: number;
    /** 0 makes the slider inert, as in Flash. */
    step: number;
    value: number;
    onChange: (value: number) => void;
    disabled?: boolean;
}

/** Where a drag left the knob, and the value it reported from there. */
interface DraggedKnob {
    x: number;
    value: number;
}

const knobPosition = (value: number, min: number, max: number, referenceWidth: number): number =>
    ((max === min) ? 0 : Math.trunc(referenceWidth * ((value - min) / (max - min))));

export const WiredSlider = ({ min, max, step, value, onChange, disabled = false }: WiredSliderProps) => {
    const style = useWiredStyle();
    const template = style.templates.slider;
    const isDisabled = useWiredDisabled(disabled);
    const fillLayout = useWiredFillLayout();
    const [ trackNode, setTrackNode ] = useState<Container | null>(null);
    const { width: trackWidth } = useLayoutSize(trackNode);
    const [ dragged, setDragged ] = useState<DraggedKnob | null>(null);
    const latestRef = useLatest({ min, max, step, value, onChange });
    const knobDrag = useSliderKnobDrag();

    const referenceWidth = Math.max(0, Math.floor(trackWidth) - template.buttonWidth);
    const knobX = (dragged && (dragged.value === value)) ? dragged.x : knobPosition(clampSliderValue(value, min, max), min, max, referenceWidth);

    const stepBy = (direction: number) => {
        knobDrag.stop();

        if (step === 0) return;

        setDragged(null);
        onChange(clampSliderValue(value + (direction * step), min, max));
    };

    const onKnobPointerDown = (event: FederatedPointerEvent) => {
        if (isDisabled || (step === 0)) return;

        event.stopPropagation();

        // The track's width as it was pressed.
        const travel = referenceWidth;

        knobDrag.start(event, knobX, travel, {
            onMove: (dragX) => {
                const latest = latestRef.current;
                const x = Math.round(dragX);
                const raw = (travel > 0) ? (((x / travel) * (latest.max - latest.min)) + latest.min) : latest.min;
                const next = clampSliderValue(Math.round(raw / latest.step) * latest.step, latest.min, latest.max);

                setDragged({ x, value: next });

                if (next !== latest.value) latest.onChange(next);
            },
        });
    };

    return (
        <Box layout={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: style.LRContainerSpacing,
            paddingLeft: style.LRContainerMargin,
            paddingRight: style.LRContainerMargin,
            paddingTop: style.LRContainerTopBottomPadding,
            paddingBottom: style.LRContainerTopBottomPadding,
            flexShrink: 0,
            ...fillLayout,
        }}
        >
            <WiredIconButton
                icon="left"
                disabled={disabled}
                onPress={() => stepBy(-1)}
            />
            <Box
                ref={setTrackNode}
                alpha={wiredDisabledAlpha(isDisabled)}
                layout={{ position: 'relative', height: template.height, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}
            >
                {(trackWidth > 0) && (
                    <ThemeImage
                        src={LayoutImage(`habbo-window-manager-com/${template.baseAsset}.png`)}
                        tint={template.baseTint ?? undefined}
                        // Stretched across the slider, drawn at its own height.
                        bitmap={{ stretchedY: false }}
                        eventMode="none"
                        layout={{ position: 'absolute', left: 0, top: 0, width: Math.floor(trackWidth), height: template.baseHeight }}
                    />
                )}
                <Box layout={{ position: 'absolute', left: 0, top: template.movementAreaY, right: 0, height: template.buttonHeight }}>
                    <ThemeImage
                        src={LayoutImage(`habbo-window-manager-com/${template.buttonAsset}.png`)}
                        // Unstretched, the window sized to its bitmap.
                        bitmap={{ stretchedX: false, stretchedY: false, fitSizeToContents: true }}
                        cursor={(isDisabled || (step === 0)) ? 'default' : 'pointer'}
                        onPointerDown={onKnobPointerDown}
                        layout={{ position: 'absolute', left: knobX, top: 0 }}
                    />
                </Box>
            </Box>
            <WiredIconButton
                icon="right"
                disabled={disabled}
                onPress={() => stepBy(1)}
            />
        </Box>
    );
};
