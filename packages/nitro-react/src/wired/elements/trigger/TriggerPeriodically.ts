/**
 * Fires repeatedly at the given interval (`TriggerPeriodically`).
 *
 * Int params: `[ interval ]`, in half seconds, 1 to `TRIGGER_PERIODICALLY_MAX`.
 */
import { clampSliderValue } from '../../common/WiredUtil';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { TriggerConfCodes } from './triggerCodes';
import { TriggerSliderForm } from './triggerShared';

export const TRIGGER_PERIODICALLY_MIN = 1;
export const TRIGGER_PERIODICALLY_MAX = 120;

export const triggerPeriodicallyTrigger: WiredElementDefinition<TriggerSliderForm> = {
    holder: 'trigger',
    code: TriggerConfCodes.TRIGGER_PERIODICALLY,
    createForm: triggerable => ({ value: clampSliderValue(getWiredInt(triggerable, 0), TRIGGER_PERIODICALLY_MIN, TRIGGER_PERIODICALLY_MAX) }),
    readIntParams: form => [ form.value ],
};
