// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper, ReadLong } from '@nitrodevco/nitro-api';

import { CollectibleBaseItemParser, ICollectibleBaseItem } from '../../../Data/CollectibleBaseItemParser';

/**
 * One NFT as a trade names it, in the inventory the trade offers from and in either side's offer: a
 * `CollectibleBaseItem` with the wallet asset id in front of it.
 *
 * The id is a long, so it is read through `ReadLong` rather than as an int.
 */
export interface ITradeNftAsset extends ICollectibleBaseItem {
    assetId: number;
}

export const TradeNftAssetParser = (wrapper: IMessageDataWrapper): ITradeNftAsset => {
    const assetId = ReadLong(wrapper);

    return { assetId, ...CollectibleBaseItemParser(wrapper) };
};
