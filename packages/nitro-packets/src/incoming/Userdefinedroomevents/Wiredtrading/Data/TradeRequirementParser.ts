// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ITradeRequirement } from './ITradeRequirement';
import { TradeRequirementRulesParser } from './TradeRequirementRulesParser';
import { TradeRequirementType } from './TradeRequirementType';

export const TradeRequirementParser = (wrapper: IMessageDataWrapper): ITradeRequirement => {
    const type: TradeRequirementType = wrapper.readInt();
    const youGetText = wrapper.readString();
    const layoutType = wrapper.readString();
    const rules = (type === TradeRequirementType.Rules) ? TradeRequirementRulesParser(wrapper) : undefined;

    return { type, youGetText, layoutType, rules };
};
