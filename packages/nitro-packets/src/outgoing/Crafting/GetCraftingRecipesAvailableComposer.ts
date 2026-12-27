// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetCraftingRecipesAvailableComposerType = {
    objectId: number;
    /** What is in the mixer right now. */
    itemIds: number[];
};

export class GetCraftingRecipesAvailableComposer implements IOutgoingPacket<GetCraftingRecipesAvailableComposerType> {
    public constructor(private params: GetCraftingRecipesAvailableComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.itemIds.length,
            ...this.params.itemIds,
        ];
    }
}
