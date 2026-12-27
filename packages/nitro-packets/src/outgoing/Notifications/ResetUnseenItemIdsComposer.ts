// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ResetUnseenItemIdsComposerType = {
    /** The unseen item category the ids belong to (`UnseenItemTracker.resetItems`). */
    category: number;
    /** The ids of that category that have been seen. */
    itemIds: number[];
};

export class ResetUnseenItemIdsComposer implements IOutgoingPacket<ResetUnseenItemIdsComposerType> {
    public constructor(private params: ResetUnseenItemIdsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.category,
            this.params.itemIds.length,
            ...this.params.itemIds,
        ];
    }
}
