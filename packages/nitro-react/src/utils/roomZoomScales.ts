/**
 * The steps the room's zoom rests on, and how build 145's `RoomDesktop` moves between them
 * (`getNextZoomScale`, `getNearestZoomScale`, `clampRoomCanvasZoomScale`).
 */

/** `RoomDesktop.ROOM_ZOOM_SCALES`. */
export const ROOM_ZOOM_SCALES = [ 0.5, 1, 2, 4, 8, 16 ];

/** `ROOM_ZOOM_EPSILON`: scales closer than this are the same step. */
const ZOOM_EPSILON = 0.001;

/** `clampRoomCanvasZoomScale`. */
export const clampZoomScale = (scale: number) => Math.max(ROOM_ZOOM_SCALES[0], Math.min(ROOM_ZOOM_SCALES[ROOM_ZOOM_SCALES.length - 1], scale));

/** `getNearestZoomScale`. */
export const getNearestZoomScale = (scale: number) => {
    let nearest = ROOM_ZOOM_SCALES[0];

    for (const candidate of ROOM_ZOOM_SCALES) {
        if (Math.abs(scale - candidate) < Math.abs(scale - nearest)) nearest = candidate;
    }

    return nearest;
};

/** `getNextZoomScale`: the step after `scale` in `direction` (1 in, -1 out), or `scale` at either end. */
export const getNextZoomScale = (scale: number, direction: number): number => {
    if (Number.isNaN(scale) || (direction === 0)) return scale;

    if (direction > 0) return ROOM_ZOOM_SCALES.find(candidate => (candidate > scale + ZOOM_EPSILON)) ?? scale;

    return [ ...ROOM_ZOOM_SCALES ].reverse().find(candidate => (candidate < scale - ZOOM_EPSILON)) ?? scale;
};

/** Whether `next` is a different step from `current`. */
export const isOtherZoomScale = (current: number, next: number) => (Math.abs(next - current) > ZOOM_EPSILON);
