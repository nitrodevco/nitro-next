/**
 * Build 140's `UnknownDefaultActionType_59ec5c` - moves the camera to a furni or a user. Int params:
 * `[ duration in ms, easing, the subject is a user ]`; the easings are the build's `UnknownClass_599a6b`.
 */
import { clamp } from '#base/utils/clamp';

import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { type CinematicSubjectForm, cinematicSubjectSources } from './cinematicSources';

/** `NumberInputParam(800, 100, 20000)`. */
export const CAMERA_MOVE_DURATION = { min: 100, max: 20000 };

/** Linear, ease in, ease out, ease in and out. A new box says 0, "none", which opens as linear. */
export const CAMERA_EASINGS = [ 1, 2, 3, 4 ];
const EASING_NONE = 0;
const EASING_LINEAR = 1;

export interface MoveCinematicCameraActionForm extends CinematicSubjectForm {
    duration: number;
    easing: number;
}

export const moveCinematicCameraAction: WiredElementDefinition<MoveCinematicCameraActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.MOVE_CINEMATIC_CAMERA,
    createForm: (triggerable) => {
        const easing = getWiredInt(triggerable, 1);

        return {
            duration: clamp(getWiredInt(triggerable, 0), CAMERA_MOVE_DURATION.min, CAMERA_MOVE_DURATION.max),
            easing: (easing === EASING_NONE) ? EASING_LINEAR : easing,
            subjectIsUser: getWiredBoolean(triggerable, 2),
        };
    },
    readIntParams: form => [ form.duration, form.easing, form.subjectIsUser ? 1 : 0 ],
    ...cinematicSubjectSources<MoveCinematicCameraActionForm>('wiredfurni.params.cinematic.subject'),
};
