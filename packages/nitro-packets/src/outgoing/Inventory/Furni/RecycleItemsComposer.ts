// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The count, then the strip ids of the furni in the slots. */
export type RecycleItemsComposerType = {
    itemIds: number[];
};

export class RecycleItemsComposer implements IOutgoingPacket<RecycleItemsComposerType> {
    public constructor(private params: RecycleItemsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.itemIds.length,
            ...this.params.itemIds,
        ];
    }
}
