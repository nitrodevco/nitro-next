// Body filled by hand: the packet sync must not replace it.
import { ITradeRequirementNode } from './ITradeRequirementNode';

/** Everything one side of a rule is made of. */
export interface ITradeRequirementRule {
    nodes: ITradeRequirementNode[];
}
