// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { ITradeRequirementRulesDefinition } from './ITradeRequirementRulesDefinition';
import { TradeRequirementRuleParser } from './TradeRequirementRuleParser';

/** Each half sits behind its own flag. */
export const TradeRequirementRulesDefinitionParser = (wrapper: IMessageDataWrapper): ITradeRequirementRulesDefinition => {
    const youGiveRule = wrapper.readBoolean() ? ParseArray(wrapper, TradeRequirementRuleParser) : undefined;
    const youGetRule = wrapper.readBoolean() ? TradeRequirementRuleParser(wrapper) : undefined;

    return { youGiveRule, youGetRule };
};
