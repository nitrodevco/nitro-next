/** Fires when the user takes the camera back with Skip (`wf_trg_cine_skip_camera`). */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const userSkipsCameraTrigger = noInputElement('trigger', TriggerConfCodes.USER_SKIPS_CAMERA);
