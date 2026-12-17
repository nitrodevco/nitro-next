/**
 * Build 140's two further effect boxes: `UnknownDefaultActionType_84d688` gives one of the effects the
 * server offers, or the one of a picked effect furniture (`userEffects.ts` has its params), and
 * `UnknownDefaultActionType_13d796` gives any effect by its number, in a sandbox. Int params of the
 * second: `[ effect id ]`.
 */
import { USER_EFFECT_ELEMENT, type UserEffectForm } from '../../common/userEffects';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';

export const giveUserEffectAction: WiredElementDefinition<UserEffectForm> = {
    holder: 'action',
    code: ActionTypeCodes.GIVE_USER_EFFECT,
    ...USER_EFFECT_ELEMENT,
};

/** `NumberInputParam(0, 0, 2147483647)`. */
export const SANDBOX_EFFECT_MAX_ID = 2147483647;

export interface SandboxEffectActionForm {
    effectId: number;
}

export const giveSandboxEffectAction: WiredElementDefinition<SandboxEffectActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.GIVE_SANDBOX_EFFECT,
    createForm: triggerable => ({ effectId: getWiredInt(triggerable, 0) }),
    readIntParams: form => [ form.effectId ],
};
