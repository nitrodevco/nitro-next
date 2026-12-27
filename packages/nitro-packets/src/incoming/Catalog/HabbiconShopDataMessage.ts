// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { IHabbiconShopCollection, parseHabbiconShopCollection } from './Data/HabbiconShopCollectionParser';

export type HabbiconShopDataMessageType = {
    collections: IHabbiconShopCollection[];
};

/** Every habbicon set of the shop, with its habbicons. */
export class HabbiconShopDataMessage implements IIncomingPacket<HabbiconShopDataMessageType> {
    public parse(wrapper: IMessageDataWrapper): HabbiconShopDataMessageType {
        return { collections: ParseArray(wrapper, parseHabbiconShopCollection) };
    }
}
