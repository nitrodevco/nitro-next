// Body filled by hand: the packet sync must not replace it.
import { ITradeRequirementRulesDefinition } from './ITradeRequirementRulesDefinition';
import { TradeRequirementRulesType } from './TradeRequirementRulesType';

/** Flash exposes the two halves of the definition directly; they are under `definition` here. */
export interface ITradeRequirementRules {
    definition: ITradeRequirementRulesDefinition;
    type: TradeRequirementRulesType;
    /** Sent with `TradeRequirementRulesType.Multiplier`; 1 otherwise. */
    multiplier: number;
    /** Sent with `TradeRequirementRulesType.AutoMultiplier`; 1 otherwise. */
    autoMultiplierMax: number;
}
