// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredTransactionDetails } from './Data/IWiredTransactionDetails';
import { WiredTransactionDetailsParser } from './Data/WiredTransactionDetailsParser';

export type WiredTransactionLogDetailsMessageType = {
    details: IWiredTransactionDetails;
};

/** The answer to `WiredTransactionGetLogDetailsComposer`. */
export class WiredTransactionLogDetailsMessage implements IIncomingPacket<WiredTransactionLogDetailsMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredTransactionLogDetailsMessageType {
        const details = WiredTransactionDetailsParser(wrapper);

        return { details };
    }
}
