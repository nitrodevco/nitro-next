// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredTradeAddDeleteItemsComposerType = {
    /** True takes the items out of the offer, false puts them in. */
    isDelete: boolean;
    /** Inventory item ids. Flash removes one at a time and adds a whole selection at once. */
    itemIds: number[];
};

/** Answered by `WiredTradeItemsUpdateMessage`. */
export class WiredTradeAddDeleteItemsComposer implements IOutgoingPacket<WiredTradeAddDeleteItemsComposerType> {
    public constructor(private params: WiredTradeAddDeleteItemsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.isDelete,
            this.params.itemIds.length,
            ...this.params.itemIds,
        ];
    }
}
