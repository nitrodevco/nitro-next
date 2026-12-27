/**
 * The move the stack is about to make is possible (`wf_cnd_valid_moves`). No params, no inputs and
 * no inverted twin.
 */
import { noInputElement } from '../../WiredElement';
import { ConditionCodes } from './conditionCodes';

export const canPerformMoveCondition = noInputElement('condition', ConditionCodes.CAN_PERFORM_MOVE);
