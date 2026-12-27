// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type TradingCloseEventMessageType = {
    /** Who closed it: the session's own id means the user did it themselves. */
    userId: number;
    /** `TRADING_CLOSE_REASON_COMMIT_ERROR` is 1; anything else is one side walking away. */
    reason: number;
};

export class TradingCloseEventMessage implements IIncomingPacket<TradingCloseEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): TradingCloseEventMessageType {
        return {
            userId: wrapper.readInt(),
            reason: wrapper.readInt(),
        };
    }
}
