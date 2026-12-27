// Body filled by hand: the packet sync must not replace it.
import { ITradeRequirementRule } from '../../Data/ITradeRequirementRule';

/** The success type that carries a reward. */
export const WIRED_TRANSACTION_SUCCESS_REWARD = 2;

/**
 * Flash also stamps each one with an `internalId` to tell two notifications apart. That is not part
 * of the packet, and is left to whoever lists them.
 */
export interface IWiredTransactionSuccessContents {
    /** Shown as `wired_transactions.notification.success.<id>`. */
    transactionSuccessTypeId: number;
    /** The three reward fields come with `WIRED_TRANSACTION_SUCCESS_REWARD`, and only when the server sent them. */
    rewardContents?: ITradeRequirementRule;
    rewardText?: string;
    openByDefault?: boolean;
}
