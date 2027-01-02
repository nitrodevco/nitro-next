import { ITradeRequirementNode } from './ITradeRequirementNode';

/** Everything one side of a rule is made of. */
export interface ITradeRequirementRule {
    nodes: ITradeRequirementNode[];
}
