// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IPrivateMarketplaceOffer, PrivateMarketplaceOffersParser } from './Data/PrivateMarketplaceOffersParser';

/**
 * Build 116's `UnknownMessageEvent_61a84e`: the private offers made to the user, the answer to
 * `GetPrivateMarketplaceOffersReceivedComposer`, which the "Private for me" page shows
 * (`MarketPlaceLogic.unk_043f33("received", ...)`). The header is the port's own (7741).
 */
export type PrivateMarketplaceOffersReceivedMessageType = {
    offers: IPrivateMarketplaceOffer[];
};

export class PrivateMarketplaceOffersReceivedMessage implements IIncomingPacket<PrivateMarketplaceOffersReceivedMessageType> {
    public parse(wrapper: IMessageDataWrapper): PrivateMarketplaceOffersReceivedMessageType {
        return { offers: PrivateMarketplaceOffersParser(wrapper) };
    }
}
