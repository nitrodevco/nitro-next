// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { TradeRequirementRuleParser } from '../../Data/TradeRequirementRuleParser';
import { IWiredTransactionSuccessContents, WIRED_TRANSACTION_SUCCESS_REWARD } from './IWiredTransactionSuccessContents';

/** The reward is read only if bytes are left, so a server that sends the bare type still parses. */
export const WiredTransactionSuccessContentsParser = (wrapper: IMessageDataWrapper): IWiredTransactionSuccessContents => {
    const contents: IWiredTransactionSuccessContents = { transactionSuccessTypeId: wrapper.readInt() };

    if ((contents.transactionSuccessTypeId === WIRED_TRANSACTION_SUCCESS_REWARD) && wrapper.bytesAvailable) {
        contents.rewardContents = TradeRequirementRuleParser(wrapper);
        contents.rewardText = wrapper.readString();
        contents.openByDefault = wrapper.readBoolean();
    }

    return contents;
};
