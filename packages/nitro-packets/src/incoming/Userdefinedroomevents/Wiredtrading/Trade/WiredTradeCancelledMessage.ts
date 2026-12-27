// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type WiredTradeCancelledMessageType = {
    /** Why, in the ids `WiredTransactionFailMessage` uses (text `wired_transactions.notification.fail.<id>`). */
    transactionFailureTypeId: number;
};

/** The wired trade was called off. */
export class WiredTradeCancelledMessage implements IIncomingPacket<WiredTradeCancelledMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredTradeCancelledMessageType {
        const transactionFailureTypeId = wrapper.readInt();

        return { transactionFailureTypeId };
    }
}
