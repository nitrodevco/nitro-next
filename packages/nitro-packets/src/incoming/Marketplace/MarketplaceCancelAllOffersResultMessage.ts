// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseInts } from '@nitrodevco/nitro-api';

/** The offers taken back, then whether it worked. */
export type MarketplaceCancelAllOffersResultMessageType = {
    offerIds: number[];
    success: boolean;
};

export class MarketplaceCancelAllOffersResultMessage implements IIncomingPacket<MarketplaceCancelAllOffersResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): MarketplaceCancelAllOffersResultMessageType {
        const offerIds = ParseInts(wrapper);
        const success = wrapper.readBoolean();

        return { offerIds, success };
    }
}
