/**
 * Fires repeatedly at a short interval (`PeriodicShort`).
 *
 * Int params: `[ interval ]`, in units of 50 milliseconds, 1 to `PERIODIC_SHORT_MAX`.
 */
import { clampSliderValue } from '../../common/WiredUtil';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { TriggerConfCodes } from './triggerCodes';
import { TriggerSliderForm } from './triggerShared';

export const PERIODIC_SHORT_MIN = 1;
export const PERIODIC_SHORT_MAX = 10;

export const periodicShortTrigger: WiredElementDefinition<TriggerSliderForm> = {
    holder: 'trigger',
    code: TriggerConfCodes.PERIODIC_SHORT,
    createForm: triggerable => ({ value: clampSliderValue(getWiredInt(triggerable, 0), PERIODIC_SHORT_MIN, PERIODIC_SHORT_MAX) }),
    readIntParams: form => [ form.value ],
};
