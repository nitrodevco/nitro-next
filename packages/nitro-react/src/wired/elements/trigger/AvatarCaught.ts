/**
 * Fires when a user collides with (is caught by) one of the picked furni (`AVATAR_CAUGHT`). No
 * params and no inputs.
 *
 * Flash also registers a second, identical class under the same code. It can never be reached, so it
 * has no entry here.
 */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const avatarCaughtTrigger = noInputElement('trigger', TriggerConfCodes.AVATAR_CAUGHT);
