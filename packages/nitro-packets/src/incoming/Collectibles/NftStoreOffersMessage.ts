// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { INftStoreOffer, NftStoreOfferParser } from '../Data/NftStoreOfferParser';

/** The collectibles shop's offers. */
export type NftStoreOffersMessageType = {
    nftStoreOffers: INftStoreOffer[];
};

export class NftStoreOffersMessage implements IIncomingPacket<NftStoreOffersMessageType> {
    public parse(wrapper: IMessageDataWrapper): NftStoreOffersMessageType {
        return { nftStoreOffers: ParseArray(wrapper, NftStoreOfferParser) };
    }
}
