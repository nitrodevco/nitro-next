/**
 * `triggerconfs/§_-a2j§` under its code of build 140 - the user takes the camera back with Skip
 * (`wf_trg_cine_skip_camera` in the hotel's furni data, the only thing that says what it is). The class
 * served `AVATAR_WALKS_ON_FURNI` until then. No params and no inputs (`INPUTS_TYPE_NONE`).
 */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const userSkipsCameraTrigger = noInputElement('trigger', TriggerConfCodes.USER_SKIPS_CAMERA);
