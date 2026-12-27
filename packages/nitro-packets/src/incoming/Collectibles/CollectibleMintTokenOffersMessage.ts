// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { IMintTokenOffer, MintTokenOfferParser } from '../Data/MintTokenOfferParser';

/** The mint token packs the user may buy with silver. */
export type CollectibleMintTokenOffersMessageType = {
    tokenOffers: IMintTokenOffer[];
};

export class CollectibleMintTokenOffersMessage implements IIncomingPacket<CollectibleMintTokenOffersMessageType> {
    public parse(wrapper: IMessageDataWrapper): CollectibleMintTokenOffersMessageType {
        return { tokenOffers: ParseArray(wrapper, MintTokenOfferParser) };
    }
}
