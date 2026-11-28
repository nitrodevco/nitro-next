// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownMarketplaceMakeOfferResult_4c18dc`, which parses as `MarketplaceMakeOfferResult`
 * does: the answer to `MakePrivateMarketplaceOfferComposer` (paired by the registry's order), 1 for
 * success and anything else the `inventory.marketplace.result.<n>` text. The inventory ends the offer
 * with it as with the public one (`MarketplaceModel.endOfferMaking`). The header is the port's own (7740).
 */
export type PrivateMarketplaceMakeOfferResultMessageType = {
    result: number;
};

export class PrivateMarketplaceMakeOfferResultMessage implements IIncomingPacket<PrivateMarketplaceMakeOfferResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): PrivateMarketplaceMakeOfferResultMessageType {
        return { result: wrapper.readInt() };
    }
}
