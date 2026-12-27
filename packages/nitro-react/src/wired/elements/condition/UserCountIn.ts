/**
 * The number of users in the room is within a range (`wf_cnd_user_count_in`); inverted
 * (`NOT_USER_COUNT_IN`), outside it.
 *
 * Int params: `[ minimum, maximum ]`, each 0 to 125, on sliders without a number input.
 */
import { clampSliderValue } from '../../common/WiredUtil';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { ConditionCodes } from './conditionCodes';

/** Both sliders' maximum. */
export const USER_COUNT_IN_MAX = 125;

export interface UserCountInConditionForm {
    min: number;
    max: number;
}

export const userCountInCondition: WiredElementDefinition<UserCountInConditionForm> = {
    holder: 'condition',
    code: ConditionCodes.USER_COUNT_IN,
    negativeCode: ConditionCodes.NOT_USER_COUNT_IN,
    createForm: triggerable => ({
        min: clampSliderValue(getWiredInt(triggerable, 0), 0, USER_COUNT_IN_MAX),
        max: clampSliderValue(getWiredInt(triggerable, 1), 0, USER_COUNT_IN_MAX),
    }),
    readIntParams: form => [ form.min, form.max ],
};
