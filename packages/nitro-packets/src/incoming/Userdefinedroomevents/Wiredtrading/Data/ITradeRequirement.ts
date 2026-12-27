// Body filled by hand: the packet sync must not replace it.
import { ITradeRequirementRules } from './ITradeRequirementRules';
import { TradeRequirementType } from './TradeRequirementType';

/** What a wired trade asks of the user. */
export interface ITradeRequirement {
    type: TradeRequirementType;
    youGetText: string;
    /** The skin of the trade window: `generic` or `games` (`PaymentContract.LAYOUT_TYPES`). */
    layoutType: string;
    /** Only with `TradeRequirementType.Rules`. */
    rules?: ITradeRequirementRules;
}
