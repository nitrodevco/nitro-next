// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type TradingAcceptEventMessageType = {
    userId: number;
    userAccepts: boolean;
};

/** One side has accepted, or taken its acceptance back. */
export class TradingAcceptEventMessage implements IIncomingPacket<TradingAcceptEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): TradingAcceptEventMessageType {
        return {
            userId: wrapper.readInt(),
            userAccepts: wrapper.readInt() > 0,
        };
    }
}
