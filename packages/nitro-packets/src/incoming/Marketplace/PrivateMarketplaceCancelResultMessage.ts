// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseInts } from '@nitrodevco/nitro-api';

/**
 * The answer to `CancelPrivateMarketplaceOfferComposer` and
 * `RecallAllPrivateMarketplaceOffersComposer`, read as `MarketplaceCancelAllOffersResultMessage` is:
 * the offers it is for, then whether they were taken back. The header is the port's own (7744).
 */
export type PrivateMarketplaceCancelResultMessageType = {
    offerIds: number[];
    success: boolean;
};

export class PrivateMarketplaceCancelResultMessage implements IIncomingPacket<PrivateMarketplaceCancelResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): PrivateMarketplaceCancelResultMessageType {
        const offerIds = ParseInts(wrapper);
        const success = wrapper.readBoolean();

        return { offerIds, success };
    }
}
