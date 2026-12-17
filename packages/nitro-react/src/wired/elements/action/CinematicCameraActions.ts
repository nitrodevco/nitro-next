/**
 * Build 140's smaller camera boxes, for the affected users:
 *
 * - `UnknownDefaultActionType_a131c1` gives the camera back: `[ zoom-back duration in ms, stop the
 *   effects too ]`;
 * - `UnknownDefaultActionType_303763` shakes it: `[ duration in ms, strength in pixels ]`;
 * - `UnknownDefaultActionType_350696` zooms it: `[ duration in ms, zoom in percent ]`.
 */
import { clamp } from '#base/utils/clamp';

import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { CINEMATIC_VIEWER_SOURCES } from './cinematicSources';

/** The range of every zoom duration. */
export const CAMERA_ZOOM_DURATION = { min: 0, max: 20000 };
/** A zoom in percent, typed as `2.00` (`precision` 2). */
export const CAMERA_ZOOM = { min: 50, max: 1600, precision: 2 };
export const CAMERA_SHAKE_DURATION = { min: 0, max: 60000 };
export const CAMERA_SHAKE_STRENGTH = { min: 1, max: 20 };

export interface StopCinematicCameraActionForm {
    duration: number;
    stopEffects: boolean;
}

export const stopCinematicCameraAction: WiredElementDefinition<StopCinematicCameraActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.STOP_CINEMATIC_CAMERA,
    createForm: triggerable => ({ duration: getWiredInt(triggerable, 0), stopEffects: getWiredBoolean(triggerable, 1) }),
    readIntParams: form => [ form.duration, form.stopEffects ? 1 : 0 ],
    ...CINEMATIC_VIEWER_SOURCES,
};

export interface ShakeCinematicCameraActionForm {
    duration: number;
    strength: number;
}

export const shakeCinematicCameraAction: WiredElementDefinition<ShakeCinematicCameraActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.SHAKE_CINEMATIC_CAMERA,
    createForm: triggerable => ({
        duration: getWiredInt(triggerable, 0),
        strength: clamp(getWiredInt(triggerable, 1), CAMERA_SHAKE_STRENGTH.min, CAMERA_SHAKE_STRENGTH.max),
    }),
    readIntParams: form => [ form.duration, form.strength ],
    ...CINEMATIC_VIEWER_SOURCES,
};

export interface ZoomCinematicCameraActionForm {
    duration: number;
    zoom: number;
}

export const zoomCinematicCameraAction: WiredElementDefinition<ZoomCinematicCameraActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.ZOOM_CINEMATIC_CAMERA,
    createForm: triggerable => ({ duration: getWiredInt(triggerable, 0), zoom: getWiredInt(triggerable, 1) }),
    readIntParams: form => [ form.duration, form.zoom ],
    ...CINEMATIC_VIEWER_SOURCES,
};
