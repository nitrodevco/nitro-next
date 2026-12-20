import { RoomEngineEvent, RoomZoomEvent } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { animateRoomCanvasScale, getCurrentRoomCanvasZoomScale, stopRoomZoomAnimation } from '#base/commands';
import { useConfigBoolean } from '#base/context/system';
import { ROOM_ZOOM_SCALES } from '#base/utils';

import { useRoomEventDispatcher } from './useRoomEventDispatcher';

/** The scale a room opens at, and the one the toggle button comes back to. */
const DEFAULT_SCALE = 1;

const toLevel = (scale: number) => Math.log(scale) / Math.LN2;

/**
 * The room tools' side of the room's zoom (`roomZoomCommands`, Flash's `RoomDesktop`): the step
 * the buttons act on and show, and the buttons themselves.
 *
 * The step is `getCurrentRoomCanvasZoomScale` - a running zoom's target, else where the canvas
 * rests - read again on every `REE_ROOM_ZOOMED`, so a zoom started elsewhere (the wheel, the
 * room's Ctrl+Alt click, the client link) is the one the buttons go on from.
 *
 * A `RoomZoomEvent` (Flash's `RoomEngineZoomEvent`, `REE_ROOM_ZOOM`) is answered as
 * `RoomUI.roomEngineEventHandler` answered it: its level becomes a scale that is zoomed to, which
 * needs `zoom.enabled` as `RoomEngine.setRoomCanvasScale` does. One that forces a flip (the upside
 * down special room effect) is `useRoomCamera`'s, which turns the canvas and re-syncs the camera
 * to it; answering it here as well would turn the canvas straight back.
 */
export const useRoomZoom = () => {
    const enabled = useConfigBoolean('zoom.enabled');
    const [ scale, setScale ] = useState(DEFAULT_SCALE);

    const zoomTo = (next: number) => {
        if (!enabled) return;

        animateRoomCanvasScale(next);
        setScale(getCurrentRoomCanvasZoomScale());
    };

    useRoomEventDispatcher<RoomZoomEvent>(RoomZoomEvent.ROOM_ZOOM, (event) => {
        if (!enabled || event.isFlipForced) return;

        // `1 << (min(5, floor(level)) - 1)`: level 1 is scale 1, and anything under 1 is half.
        zoomTo((event.level < 1) ? 0.5 : (1 << (Math.min(5, Math.floor(event.level)) - 1)));
    });

    useRoomEventDispatcher<RoomEngineEvent>(RoomEngineEvent.CINEMATIC_CAMERA_ZOOM, () => stopRoomZoomAnimation());

    useRoomEventDispatcher<RoomEngineEvent>(RoomEngineEvent.ROOM_ZOOMED, () => {
        const current = getCurrentRoomCanvasZoomScale();

        if (current !== scale) setScale(current);
    });

    const index = ROOM_ZOOM_SCALES.indexOf(scale);
    const canZoomIn = enabled && (index >= 0) && (index < ROOM_ZOOM_SCALES.length - 1);
    const canZoomOut = enabled && (index > 0);

    return {
        scale,
        /** What the toolbar prints: level 1 is scale 1, and each doubling is one more. */
        level: Math.round(toLevel(scale)) + 1,
        canZoomIn,
        canZoomOut,
        zoomIn: () => canZoomIn && zoomTo(ROOM_ZOOM_SCALES[index + 1]),
        zoomOut: () => canZoomOut && zoomTo(ROOM_ZOOM_SCALES[index - 1]),
        /** `RoomDesktop.toggleZoom` - the old one-click zoom, between full size and half. */
        toggleZoom: () => zoomTo((scale === DEFAULT_SCALE) ? ROOM_ZOOM_SCALES[0] : DEFAULT_SCALE),
    };
};
