// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Extend or buy out a rented furni in the inventory. */
export type ExtendRentOrBuyoutStripItemComposerType = {
    itemId: number;
    isBuyout: boolean;
};

export class ExtendRentOrBuyoutStripItemComposer implements IOutgoingPacket<ExtendRentOrBuyoutStripItemComposerType> {
    public constructor(private params: ExtendRentOrBuyoutStripItemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.itemId,
            this.params.isBuyout,
        ];
    }
}
