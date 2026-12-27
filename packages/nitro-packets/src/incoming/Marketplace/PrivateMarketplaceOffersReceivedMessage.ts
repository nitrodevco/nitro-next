// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IPrivateMarketplaceOffer, PrivateMarketplaceOffersParser } from './Data/PrivateMarketplaceOffersParser';

/**
 * The private offers made to the user, shown on the "Private for me" page: the answer to
 * `GetPrivateMarketplaceOffersReceivedComposer`. The header is the port's own (7741).
 */
export type PrivateMarketplaceOffersReceivedMessageType = {
    offers: IPrivateMarketplaceOffer[];
};

export class PrivateMarketplaceOffersReceivedMessage implements IIncomingPacket<PrivateMarketplaceOffersReceivedMessageType> {
    public parse(wrapper: IMessageDataWrapper): PrivateMarketplaceOffersReceivedMessageType {
        return { offers: PrivateMarketplaceOffersParser(wrapper) };
    }
}
