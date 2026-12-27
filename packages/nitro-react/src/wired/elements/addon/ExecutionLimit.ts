/**
 * The stack runs at most so many times (`setexecutions`, 1 to 100) within a time window
 * (`settimewindow`, 1 to 20 pulses of half a second) (`wf_xtra_execution_limit`).
 *
 * Int params: `[ executions, time window in pulses ]`.
 */
import { clampSliderValue } from '../../common/WiredUtil';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { AddonCodes } from './addonCodes';

export const EXECUTION_LIMIT_MAX_EXECUTIONS = 100;
export const EXECUTION_LIMIT_MAX_TIME_WINDOW = 20;

export interface ExecutionLimitAddonForm {
    executions: number;
    timeWindow: number;
}

export const executionLimitAddon: WiredElementDefinition<ExecutionLimitAddonForm> = {
    holder: 'addon',
    code: AddonCodes.EXECUTION_LIMIT,
    createForm: triggerable => ({
        executions: clampSliderValue(getWiredInt(triggerable, 0), 1, EXECUTION_LIMIT_MAX_EXECUTIONS),
        timeWindow: clampSliderValue(getWiredInt(triggerable, 1), 1, EXECUTION_LIMIT_MAX_TIME_WINDOW),
    }),
    readIntParams: form => [ form.executions, form.timeWindow ],
};
