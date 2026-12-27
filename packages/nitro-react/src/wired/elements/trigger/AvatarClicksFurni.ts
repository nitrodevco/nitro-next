/** Fires when a user clicks one of the picked furni (`AVATAR_CLICKS_FURNI`). No params and no inputs. */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const avatarClicksFurniTrigger = noInputElement('trigger', TriggerConfCodes.AVATAR_CLICKS_FURNI);
