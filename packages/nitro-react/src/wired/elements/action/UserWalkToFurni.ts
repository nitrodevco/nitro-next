/**
 * Build 140's `UnknownDefaultActionType_f3e025` - walks a user whose camera wired controls to a furni.
 * No params, only the usage info and the two sources.
 */
import { noInputElement } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const userWalkToFurniAction = {
    ...noInputElement('action', ActionTypeCodes.USER_WALK_TO_FURNI),
    furniSelectionTitle: () => 'wiredfurni.params.sources.furni.title.mv.1',
    userSelectionTitle: () => 'wiredfurni.params.sources.furni.title.mv_user2',
    advancedAlwaysVisible: true,
    forceHidePickFurniInstructions: true,
};
