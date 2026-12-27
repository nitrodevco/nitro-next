/**
 * More than the set time has passed since the room's timer was last reset (`wf_cnd_time_more_than`).
 *
 * Int params: `[ pulses ]`, half seconds, 2 to 1201. The slider (1 to 1200 in half seconds) shows
 * one pulse less than the box holds, and the save adds it back, as in Flash.
 */
import { clampSliderValue } from '../../common/WiredUtil';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { ConditionCodes } from './conditionCodes';

export const TIME_ELAPSED_MORE_MIN = 1;
export const TIME_ELAPSED_MORE_MAX = 1200;

export interface TimeElapsedMoreConditionForm {
    /** The slider's value: the box's pulses minus one. */
    time: number;
}

export const timeElapsedMoreCondition: WiredElementDefinition<TimeElapsedMoreConditionForm> = {
    holder: 'condition',
    code: ConditionCodes.TIME_ELAPSED_MORE,
    createForm: triggerable => ({ time: clampSliderValue(getWiredInt(triggerable, 0) - 1, TIME_ELAPSED_MORE_MIN, TIME_ELAPSED_MORE_MAX) }),
    readIntParams: form => [ form.time + 1 ],
};
