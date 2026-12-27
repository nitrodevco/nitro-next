/**
 * The user who triggered the stack stands on one of the picked furni (`wf_cnd_trggrer_on_frn`);
 * inverted (`NOT_TRIGGERER_IS_ON_FURNI`), on none of them.
 *
 * No params and no inputs: the box is its furni selection.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { ConditionCodes } from './conditionCodes';

export const triggererIsOnFurniCondition: WiredElementDefinition<Record<string, never>> = {
    holder: 'condition',
    code: ConditionCodes.TRIGGERER_IS_ON_FURNI,
    negativeCode: ConditionCodes.NOT_TRIGGERER_IS_ON_FURNI,
    createForm: () => ({}),
};
