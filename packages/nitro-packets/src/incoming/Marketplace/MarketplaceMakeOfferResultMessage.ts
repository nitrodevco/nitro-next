// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** 1 is success, anything else the `inventory.marketplace.result.<n>` text. */
export type MarketplaceMakeOfferResultMessageType = {
    result: number;
};

export class MarketplaceMakeOfferResultMessage implements IIncomingPacket<MarketplaceMakeOfferResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): MarketplaceMakeOfferResultMessageType {
        const result = wrapper.readInt();

        return { result };
    }
}
