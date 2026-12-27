// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type TradeOpenFailedEventPaserMessageType = {
    /** Names the `inventory.trading.openfail.<reason>` text; 7 and 8 are "a trade is already open". */
    reason: number;
    otherUserName: string;
};

export class TradeOpenFailedEventPaserMessage implements IIncomingPacket<TradeOpenFailedEventPaserMessageType> {
    public parse(wrapper: IMessageDataWrapper): TradeOpenFailedEventPaserMessageType {
        return {
            reason: wrapper.readInt(),
            otherUserName: wrapper.readString(),
        };
    }
}
