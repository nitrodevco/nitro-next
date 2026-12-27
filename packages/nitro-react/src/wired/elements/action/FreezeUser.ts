/**
 * Freezes the selected users in place with an effect (`wf_act_freeze`).
 *
 * Int params: `[ effect, cancel on teleport ]`. The effect is 0 to 4
 * (`wiredfurni.params.freeze.effect.<n>`), then whether a teleport ends the freeze.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';

export const FREEZE_USER_EFFECTS = [ 0, 1, 2, 3, 4 ];

export interface FreezeUserActionForm {
    effect: number;
    cancelOnTeleport: boolean;
}

export const freezeUserAction: WiredElementDefinition<FreezeUserActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.FREEZE_USER,
    createForm: triggerable => ({ effect: getWiredInt(triggerable, 0), cancelOnTeleport: getWiredBoolean(triggerable, 1) }),
    readIntParams: form => [ form.effect, form.cancelOnTeleport ? 1 : 0 ],
};
