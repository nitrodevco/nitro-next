// Body filled by hand: the packet sync must not replace it.
import { IChestItemType } from '@nitrodevco/nitro-api';

import { TradeRequirementNodeType } from './TradeRequirementNodeType';

/** An amount of coins, or an amount of one furni type. */
export interface ITradeRequirementNode {
    type: TradeRequirementNodeType;
    amount: number;
    /** Only on a `TradeRequirementNodeType.Furni` node. */
    itemType?: IChestItemType;
}
