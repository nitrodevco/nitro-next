/**
 * Fires when a counter clock reaches the given time (`ClockReachTime`).
 *
 * Int params: `[ seconds, minutes, half second ]`. The seconds slider works in half seconds (0 to
 * 119), split on save into whole seconds and a 0/1 half.
 */
import { clampSliderValue } from '../../common/WiredUtil';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { TriggerConfCodes } from './triggerCodes';

export const CLOCK_REACH_TIME_MAX_HALF_SECONDS = 119;
export const CLOCK_REACH_TIME_MAX_MINUTES = 99;

export interface ClockReachTimeTriggerForm {
    /** The seconds slider, in half seconds. */
    halfSeconds: number;
    minutes: number;
}

export const clockReachTimeTrigger: WiredElementDefinition<ClockReachTimeTriggerForm> = {
    holder: 'trigger',
    code: TriggerConfCodes.CLOCK_REACH_TIME,
    createForm: triggerable => ({
        halfSeconds: clampSliderValue((getWiredInt(triggerable, 0) * 2) + getWiredInt(triggerable, 2), 0, CLOCK_REACH_TIME_MAX_HALF_SECONDS),
        minutes: clampSliderValue(getWiredInt(triggerable, 1), 0, CLOCK_REACH_TIME_MAX_MINUTES),
    }),
    readIntParams: form => [ Math.floor(form.halfSeconds / 2), form.minutes, form.halfSeconds % 2 ],
};
