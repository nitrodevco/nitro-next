/**
 * Build 140's `UnknownDefaultActionType_b4312b` - the name of the pet to act on (its tooltip: "the pet to
 * walk to the furni"). String param: the name. The user source is the pets'.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

/** `TextInputParam("", 32)`. */
export const PET_NAME_MAX_LENGTH = 32;

export interface SetPetNameActionForm {
    name: string;
}

export const setPetNameAction: WiredElementDefinition<SetPetNameActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.SET_PET_NAME,
    createForm: triggerable => ({ name: triggerable.stringParam }),
    readStringParam: form => form.name,
    userSelectionTitle: () => 'wiredfurni.params.sources.users.title.pets',
    advancedAlwaysVisible: true,
    forceHidePickFurniInstructions: true,
};
