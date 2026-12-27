// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { ITradeRequirementRule } from './ITradeRequirementRule';
import { TradeRequirementNodeParser } from './TradeRequirementNodeParser';

export const TradeRequirementRuleParser = (wrapper: IMessageDataWrapper): ITradeRequirementRule => {
    return {
        nodes: ParseArray(wrapper, TradeRequirementNodeParser),
    };
};
