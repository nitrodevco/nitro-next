// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type MarketplaceClearOwnHistoryResultMessageType = {
    success: boolean;
};

export class MarketplaceClearOwnHistoryResultMessage implements IIncomingPacket<MarketplaceClearOwnHistoryResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): MarketplaceClearOwnHistoryResultMessageType {
        const success = wrapper.readBoolean();

        return { success };
    }
}
