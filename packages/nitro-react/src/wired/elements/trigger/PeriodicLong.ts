/**
 * Fires repeatedly at a long interval (`PeriodicLong`).
 *
 * Int params: `[ interval ]`, in units of five seconds, 1 to `PERIODIC_LONG_MAX`.
 */
import { clampSliderValue } from '../../common/WiredUtil';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { TriggerConfCodes } from './triggerCodes';
import { TriggerSliderForm } from './triggerShared';

export const PERIODIC_LONG_MIN = 1;
export const PERIODIC_LONG_MAX = 120;

export const periodicLongTrigger: WiredElementDefinition<TriggerSliderForm> = {
    holder: 'trigger',
    code: TriggerConfCodes.PERIODIC_LONG,
    createForm: triggerable => ({ value: clampSliderValue(getWiredInt(triggerable, 0), PERIODIC_LONG_MIN, PERIODIC_LONG_MAX) }),
    readIntParams: form => [ form.value ],
};
