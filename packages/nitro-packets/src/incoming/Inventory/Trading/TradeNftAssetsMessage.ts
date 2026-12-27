// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { ITradeNftAsset, TradeNftAssetParser } from './Data/TradeNftAssetParser';

export type TradeNftAssetsMessageType = {
    /** The NFTs the session's own user has put in; the packet names the sides "my" and "their", not by id. */
    myItems: ITradeNftAsset[];
    theirItems: ITradeNftAsset[];
};

/** The NFT half of a trade's offers, sent whenever either side changes it. */
export class TradeNftAssetsMessage implements IIncomingPacket<TradeNftAssetsMessageType> {
    public parse(wrapper: IMessageDataWrapper): TradeNftAssetsMessageType {
        const myItems = ParseArray(wrapper, TradeNftAssetParser);
        const theirItems = ParseArray(wrapper, TradeNftAssetParser);

        return { myItems, theirItems };
    }
}
