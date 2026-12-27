// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to `BuyPrivateMarketplaceOfferComposer`: the result (1 bought, 4 not enough credits,
 * anything else not bought) and the offer it is for, which releases that offer's button. The header
 * is the port's own (7743).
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
