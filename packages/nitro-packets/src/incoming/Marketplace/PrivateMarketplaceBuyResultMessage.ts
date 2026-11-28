// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownMessageEvent_8819da` (parser `UnknownClass_11760e`): the answer to
 * `BuyPrivateMarketplaceOfferComposer` - the result (1 bought, 4 not enough credits, anything else
 * not bought) and the offer it is for, which releases that offer's button
 * (`UnknownClass_7924a9.onBuyResult`). The header is the port's own (7743).
 */
export type PrivateMarketplaceBuyResultMessageType = {
    result: number;
    offerId: number;
};

export class PrivateMarketplaceBuyResultMessage implements IIncomingPacket<PrivateMarketplaceBuyResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): PrivateMarketplaceBuyResultMessageType {
        const result = wrapper.readInt();
        const offerId = wrapper.readInt();

        return { result, offerId };
    }
}
