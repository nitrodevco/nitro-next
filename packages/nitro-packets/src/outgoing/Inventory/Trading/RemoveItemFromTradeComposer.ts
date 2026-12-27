// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RemoveItemFromTradeComposerType = {
    /** The item's strip id (`FurnitureItem.id`). */
    itemId: number;
};

export class RemoveItemFromTradeComposer implements IOutgoingPacket<RemoveItemFromTradeComposerType> {
    public constructor(private params: RemoveItemFromTradeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.itemId,
        ];
    }
}
