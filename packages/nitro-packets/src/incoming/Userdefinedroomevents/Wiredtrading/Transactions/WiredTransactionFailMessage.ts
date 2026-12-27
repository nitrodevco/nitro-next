// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type WiredTransactionFailMessageType = {
    /** Shown as `wired_transactions.notification.fail.<id>`; `WiredTradeCancelledMessage` uses the same ids. */
    transactionFailureTypeId: number;
};

/** A wired transaction was refused. */
export class WiredTransactionFailMessage implements IIncomingPacket<WiredTransactionFailMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredTransactionFailMessageType {
        const transactionFailureTypeId = wrapper.readInt();

        return { transactionFailureTypeId };
    }
}
