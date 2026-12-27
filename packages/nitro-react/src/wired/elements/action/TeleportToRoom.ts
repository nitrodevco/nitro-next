/**
 * Sends the selected users to another room (`TELEPORT_TO_ROOM`). The box has nothing but its code:
 * no params, no view.
 */
import { noInputElement } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const teleportToRoomAction = noInputElement('action', ActionTypeCodes.TELEPORT_TO_ROOM);
