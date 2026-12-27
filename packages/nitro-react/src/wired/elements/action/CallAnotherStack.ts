/**
 * Runs the stacks under the picked furni (`CALL_ANOTHER_STACK`). The negative code,
 * `NEG_CALL_ANOTHER_STACK`, is the same box in its inverted form, served by this element. No params
 * and no inputs, only the furni selection.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const callAnotherStackAction: WiredElementDefinition<Record<string, never>> = {
    holder: 'action',
    code: ActionTypeCodes.CALL_ANOTHER_STACK,
    negativeCode: ActionTypeCodes.NEG_CALL_ANOTHER_STACK,
    createForm: () => ({}),
};
