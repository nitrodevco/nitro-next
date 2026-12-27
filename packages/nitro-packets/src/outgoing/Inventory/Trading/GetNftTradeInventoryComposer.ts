// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetNftTradeInventoryComposerType = object;

/** Asks for the NFTs a trade may offer; answered by `TradeNftAssetInventoryMessage`. */
export class GetNftTradeInventoryComposer implements IOutgoingPacket<GetNftTradeInventoryComposerType> {
    public constructor(private params: GetNftTradeInventoryComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
