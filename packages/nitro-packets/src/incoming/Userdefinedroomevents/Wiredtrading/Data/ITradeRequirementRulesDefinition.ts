// Body filled by hand: the packet sync must not replace it.
import { ITradeRequirementRule } from './ITradeRequirementRule';

/**
 * The alternatives the user may give, and what comes back. Either half is absent when its flag on
 * the wire is false (Flash keeps `null` there), and a payment is told from a trade by `youGetRule`
 * being absent or empty.
 */
export interface ITradeRequirementRulesDefinition {
    youGiveRule?: ITradeRequirementRule[];
    youGetRule?: ITradeRequirementRule;
}
