// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { CollectiblesProductItemParser, ICollectiblesProductItem } from '../Data/CollectiblesProductItemParser';

/** The furni types the user may mint. */
export type CollectableMintableItemTypesMessageType = {
    collectibleProductItems: ICollectiblesProductItem[];
};

export class CollectableMintableItemTypesMessage implements IIncomingPacket<CollectableMintableItemTypesMessageType> {
    public parse(wrapper: IMessageDataWrapper): CollectableMintableItemTypesMessageType {
        return { collectibleProductItems: ParseArray(wrapper, CollectiblesProductItemParser) };
    }
}
