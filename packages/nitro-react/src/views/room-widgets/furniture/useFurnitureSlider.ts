import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { useState } from 'react';

import { useWindowPointerDrag } from '#base/hooks';
import { ClientToStage, LayoutImage, TemplateBindings, TemplateWindows } from '#base/theme';

/** The button's travel in pixels: the movement area's width less the button's (206 - 12). */
const REFERENCE_WIDTH = 194;

export interface FurnitureSliderOptions {
    /** The window holding `slider_base` and `slider_movement_area`: `brightness_container`, `hue_container`... */
    container: string;
    value: number;
    min: number;
    max: number;
    /**
     * If true, reports on every event the button sees and never moves it back, as the background
     * toner does. The dimmer reports only on release, and then snaps the button to its value.
     */
    reportOnEveryEvent: boolean;
    onChange: (value: number) => void;
}

export interface FurnitureSlider {
    /** `slider_base` and `slider_button` of the container, by path. */
    bindings: TemplateBindings;
    /** Puts the button where the value (or the drag) says, through the window model. */
    arrange: (windows: TemplateWindows) => void;
}

/**
 * The dimmer's brightness slider and the background toner's channel sliders
 * (`DimmerViewAlphaSlider`, `BackgroundColorWidgetSlider`).
 *
 * The layout puts the button at y 7, which clips it to its top 10 pixels. The first move (a new x or
 * a drag) pulls it up to y 0 for good, as `bound_to_parent_rect` does in Flash.
 *
 * The template's own drag (`useDragTarget`) moves the button; this hook only reads the drag and
 * holds the laid-out place while it lasts. At release the engine's move is dropped (`dropToLayout`)
 * and the button is laid out by its value, so no offset is left over for a later value (another
 * preset, a reopen), which a layout bounded to the area could not allow for.
 */
export const useFurnitureSlider = ({ container, value, min, max, reportOnEveryEvent, onChange }: FurnitureSliderOptions): FurnitureSlider => {
    const pointerDrag = useWindowPointerDrag();
    /** The place held during a drag, so that only the engine's offset moves the button. */
    const [ held, setHeld ] = useState<{ x: number; y: number | undefined } | null>(null);
    /** The background toner's button stays where it was dropped, while the value is still the one read from there. */
    const [ dropped, setDropped ] = useState<{ x: number; value: number } | null>(null);
    const [ moved, setMoved ] = useState(false);

    const getSliderPosition = (next: number) => Math.trunc(REFERENCE_WIDTH * ((next - min) / (max - min)));
    const getValue = (x: number) => Math.trunc((x / REFERENCE_WIDTH) * (max - min)) + min;

    /** Where the button shows, in the movement area. */
    const x = (dropped && (dropped.value === value)) ? dropped.x : getSliderPosition(value);

    // In Flash only a change of x drops the button to y 0.
    if (!moved && (x !== 0)) setMoved(true);

    const layoutX = held ? held.x : x;
    const layoutY = held ? held.y : (moved ? 0 : undefined);

    const report = (buttonX: number) => {
        const next = getValue(buttonX);

        if (!reportOnEveryEvent) setDropped(null);
        else setDropped({ x: buttonX, value: next });

        onChange(next);
    };

    const onPointerDown = (event: FederatedPointerEvent) => {
        const target = event.currentTarget as PixiContainer | null;

        if (!target || (event.button !== 0)) return;

        // The grab offset is kept, so the pressed pixel stays under the pointer.
        const startClient = { x: event.clientX, y: event.clientY };
        const startGlobal = { x: event.global.x, y: event.global.y };
        // The button's space as the press found it: what draws it moves with it, so the pointer
        // is read against where it was, not where the drag has taken it.
        const space = target.worldTransform.clone();
        const grabX = space.applyInverse(startGlobal).x;
        const startX = x;
        let current = startX;
        let anyMove = false;

        setHeld({ x: layoutX, y: layoutY });

        if (reportOnEveryEvent) report(current);

        const move = (moveEvent: PointerEvent) => {
            anyMove = true;

            const pointerX = space.applyInverse({ x: startGlobal.x + ClientToStage(moveEvent.clientX - startClient.x), y: startGlobal.y + ClientToStage(moveEvent.clientY - startClient.y) }).x;
            const next = Math.min(REFERENCE_WIDTH, Math.max(0, startX + Math.trunc(pointerX - grabX)));

            if (next === current) return;

            current = next;

            if (reportOnEveryEvent) report(next);
        };

        // A release anywhere ends the drag.
        pointerDrag.start(event.pointerId, {
            onMove: move,
            onEnd: () => {
                // Any move of the drag drops the button to y 0.
                if (anyMove) setMoved(true);

                setHeld(null);
                report(current);
            },
        });
    };

    return {
        bindings: {
            [`${container}/slider_base`]: { asset: LayoutImage('habbo-room-ui-com/dimmer_slider_base.png') },
            [`${container}/slider_button`]: {
                asset: LayoutImage('habbo-room-ui-com/dimmer_slider_button.png'),
                dropToLayout: true,
                onPointerOver: reportOnEveryEvent ? () => report(x) : undefined,
                onPointerDown,
            },
        },
        arrange: ({ find }) => {
            const button = find(`${container}/slider_button`);

            if (!button) return;

            if (layoutY !== undefined) button.setY(layoutY);

            button.setX(layoutX);
        },
    };
};
