/** Fires when a user enters the room (`AVATAR_ENTERS_ROOM`). No params and no inputs. */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const avatarEntersRoomTrigger = noInputElement('trigger', TriggerConfCodes.AVATAR_ENTERS_ROOM);
