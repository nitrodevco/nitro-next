/**
 * Build 140's `UnknownDefaultConditionType_e4c7cb` - the user wears the picked effect, or the one of a
 * picked effect furniture; inverted, does not. Params as `userEffects.ts` has them.
 */
import { USER_EFFECT_ELEMENT, type UserEffectForm } from '../../common/userEffects';
import type { WiredElementDefinition } from '../../WiredElement';
import { ConditionCodes } from './conditionCodes';

export const hasUserEffectCondition: WiredElementDefinition<UserEffectForm> = {
    holder: 'condition',
    code: ConditionCodes.HAS_USER_EFFECT,
    negativeCode: ConditionCodes.NOT_HAS_USER_EFFECT,
    ...USER_EFFECT_ELEMENT,
};
