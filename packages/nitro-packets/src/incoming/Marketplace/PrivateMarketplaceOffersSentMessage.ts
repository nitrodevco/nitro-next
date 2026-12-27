// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IPrivateMarketplaceOffer, PrivateMarketplaceOffersParser } from './Data/PrivateMarketplaceOffersParser';

/**
 * The private offers the user made, shown on the "My private offers" page: the answer to
 * `GetPrivateMarketplaceOffersSentComposer`. The header is the port's own (7742).
 */
export type PrivateMarketplaceOffersSentMessageType = {
    offers: IPrivateMarketplaceOffer[];
};

export class PrivateMarketplaceOffersSentMessage implements IIncomingPacket<PrivateMarketplaceOffersSentMessageType> {
    public parse(wrapper: IMessageDataWrapper): PrivateMarketplaceOffersSentMessageType {
        return { offers: PrivateMarketplaceOffersParser(wrapper) };
    }
}
