/** Fires when a user leaves the room (`AVATAR_LEAVES_ROOM`). No params and no inputs. */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const avatarLeavesRoomTrigger = noInputElement('trigger', TriggerConfCodes.AVATAR_LEAVES_ROOM);
