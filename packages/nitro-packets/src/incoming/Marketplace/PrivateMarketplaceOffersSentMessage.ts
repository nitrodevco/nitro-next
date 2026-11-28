// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IPrivateMarketplaceOffer, PrivateMarketplaceOffersParser } from './Data/PrivateMarketplaceOffersParser';

/**
 * Build 116's `UnknownMessageEvent_de6d03`, which extends the received list's event: the private
 * offers the user made, the answer to `GetPrivateMarketplaceOffersSentComposer`, which the "My
 * private offers" page shows (`MarketPlaceLogic.unk_043f33("sent", ...)`). The header is the port's
 * own (7742).
 */
export type PrivateMarketplaceOffersSentMessageType = {
    offers: IPrivateMarketplaceOffer[];
};

export class PrivateMarketplaceOffersSentMessage implements IIncomingPacket<PrivateMarketplaceOffersSentMessageType> {
    public parse(wrapper: IMessageDataWrapper): PrivateMarketplaceOffersSentMessageType {
        return { offers: PrivateMarketplaceOffersParser(wrapper) };
    }
}
