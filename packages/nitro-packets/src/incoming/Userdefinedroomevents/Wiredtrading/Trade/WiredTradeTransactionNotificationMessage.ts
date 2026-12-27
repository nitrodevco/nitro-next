// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type WiredTradeTransactionNotificationMessageType = {
    /** Shown as `wired_transactions.notification.trade_error.<id>`. */
    tradeTransactionNotificationId: number;
};

/** A notice about a wired trade, by id. */
export class WiredTradeTransactionNotificationMessage implements IIncomingPacket<WiredTradeTransactionNotificationMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredTradeTransactionNotificationMessageType {
        const tradeTransactionNotificationId = wrapper.readInt();

        return { tradeTransactionNotificationId };
    }
}
