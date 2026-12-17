/**
 * Build 140's `UnknownDefaultConditionType_9fc254` - wired controls the user's camera; inverted, does
 * not. No params and no inputs, only the user source, which always shows.
 */
import { noInputElement } from '../../WiredElement';
import { ConditionCodes } from './conditionCodes';

export const cinematicCameraControlledCondition = {
    ...noInputElement('condition', ConditionCodes.CINEMATIC_CAMERA_CONTROLLED),
    negativeCode: ConditionCodes.NOT_CINEMATIC_CAMERA_CONTROLLED,
    advancedAlwaysVisible: true,
};
