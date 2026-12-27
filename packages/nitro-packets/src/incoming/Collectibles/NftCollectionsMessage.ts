// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { INftCollection, NftCollectionParser } from '../Data/NftCollectionParser';

/** The collection sets of the wallet asked for. */
export type NftCollectionsMessageType = {
    nftCollections: INftCollection[];
};

export class NftCollectionsMessage implements IIncomingPacket<NftCollectionsMessageType> {
    public parse(wrapper: IMessageDataWrapper): NftCollectionsMessageType {
        return { nftCollections: ParseArray(wrapper, NftCollectionParser) };
    }
}
