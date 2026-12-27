/**
 * The room's animated zoom (`RoomDesktop`), for the room tools' buttons, the `REE_ROOM_ZOOM` event
 * and Ctrl+wheel over the room. A target scale is set and, for the wheel, the point to zoom about;
 * each frame the canvas moves towards it in log space and sits exactly on it once within `0.01`. The
 * next step counts from the target while one runs, else from the canvas's nearest step.
 *
 * Each step runs before the room engine's tick draws the frame, so the room is drawn at the scale
 * everything placed over it is placed by. Every change of scale is announced (`REE_ROOM_ZOOMED`) for
 * the camera to follow.
 *
 * The cinematic camera may not allow the zoom; where it does, the user's zoom ends the camera's own,
 * and the camera's ends the user's.
 */
import { RoomEngineEvent } from '@nitrodevco/nitro-api';
import { GetTicker } from '@nitrodevco/nitro-renderer';
import { Point, Ticker, UPDATE_PRIORITY } from 'pixi.js';

import { getRoom } from '#base/context/room';
import { configBoolean } from '#base/context/system';
import { clampZoomScale, getNearestZoomScale } from '#base/utils';

/** Zoom levels crossed per reference frame; a frame counts as at most `MAX_FRAME_MS`. */
const LEVELS_PER_FRAME = 0.14;
const REFERENCE_FRAME_MS = 1000 / 60;
const MAX_FRAME_MS = 50;

/** Close enough to the target to stop animating and sit exactly on it. */
const SETTLE_EPSILON = 0.01;

/** Ahead of the room engine's `UPDATE_PRIORITY.HIGH` tick. */
const ZOOM_STEP_PRIORITY = UPDATE_PRIORITY.HIGH + 1;

type ZoomAnimation = {
    /** The room it was started in: a room left mid-zoom takes it no further. */
    roomId: number;
    target: number;
    /** The canvas point the scale changes about; the canvas's centre when there is none. */
    pivot: Point | undefined;
};

let animation: ZoomAnimation | undefined;
let stepping = false;

const toLevel = (scale: number) => Math.log(scale) / Math.LN2;

const stopStepping = () => {
    if (!stepping) return;

    stepping = false;
    GetTicker().remove(step);
};

/** The room is read each frame, never captured: a disposed one has no canvas. */
function step(ticker: Ticker) {
    const room = getRoom();
    const canvas = room?.canvas;

    if (!animation || !room || !canvas || (room.roomId !== animation.roomId)) {
        animation = undefined;
        stopStepping();

        return;
    }

    const { target, pivot } = animation;

    const setScale = (scale: number) => {
        canvas.setScale(scale, pivot);
        room.eventDispatcher.dispatchEvent(new RoomEngineEvent(RoomEngineEvent.ROOM_ZOOMED, room.roomId));
    };

    const from = toLevel(canvas.scale);
    const distance = toLevel(target) - from;

    if (Math.abs(distance) <= SETTLE_EPSILON) {
        animation = undefined;
        stopStepping();
        setScale(target);

        return;
    }

    const travel = Math.min(
        Math.abs(distance),
        LEVELS_PER_FRAME * Math.min(ticker.deltaMS, MAX_FRAME_MS) / REFERENCE_FRAME_MS,
    );

    setScale(Math.pow(2, from + ((distance < 0) ? -travel : travel)));
}

/** The running zoom's target, else the canvas's nearest step; 1 without a zoomable room. */
export const getCurrentRoomCanvasZoomScale = (): number => {
    const room = getRoom();

    if (!room?.canvas || !configBoolean('zoom.enabled')) return 1;

    return getNearestZoomScale(animation?.target ?? room.canvas.scale);
};

/**
 * Zooms the room to `scale`, about `pivot` (canvas pixels, the wheel's pointer) when given and about
 * the canvas's centre otherwise. Needs `zoom.enabled`, and a cinematic camera that allows it.
 */
export const animateRoomCanvasScale = (scale: number, pivot?: { x: number; y: number }) => {
    const room = getRoom();

    if (!room?.canvas || Number.isNaN(scale) || !configBoolean('zoom.enabled') || !room.isManualZoomAllowed) return;

    // The user's own zoom ends the cinematic camera's.
    room.dispatchEvent(new RoomEngineEvent(RoomEngineEvent.CINEMATIC_CAMERA_MANUAL_ZOOM, room.roomId));

    animation = {
        roomId: room.roomId,
        target: clampZoomScale(scale),
        pivot: pivot ? new Point(pivot.x, pivot.y) : undefined,
    };

    if (stepping) return;

    stepping = true;
    GetTicker().add(step, undefined, ZOOM_STEP_PRIORITY);
};

/** The cinematic camera took the zoom; the user's stops where it is. */
export const stopRoomZoomAnimation = () => {
    animation = undefined;
    stopStepping();
};
