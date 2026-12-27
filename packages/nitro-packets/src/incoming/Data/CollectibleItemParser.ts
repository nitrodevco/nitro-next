// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper, ParseInts } from '@nitrodevco/nitro-api';

import { ICollectibleBaseItem } from './CollectibleBaseItemParser';

/**
 * A `CollectibleBaseItem` with how many of it the wallet holds, read after the score and before the
 * pet figure. Spelled out rather than calling `CollectibleBaseItemParser` with a hook, so the reads
 * stand in wire order.
 */
export interface ICollectibleItem extends ICollectibleBaseItem {
    amount: number;
}

export const CollectibleItemParser = (wrapper: IMessageDataWrapper): ICollectibleItem => {
    const productTypeId = wrapper.readShort();
    const itemTypeId = wrapper.readString();
    const score = wrapper.readInt();
    const amount = wrapper.readInt();
    const petFigureString = wrapper.readString();
    const figureSetIds = ParseInts(wrapper);
    const productCode = wrapper.readString();
    const rarity = wrapper.readString();

    return { productTypeId, itemTypeId, score, amount, petFigureString, figureSetIds, productCode, rarity };
};
