// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type AddItemToTradeComposerType = {
    /** The item's strip id (`FurnitureItem.id`). */
    itemId: number;
};

export class AddItemToTradeComposer implements IOutgoingPacket<AddItemToTradeComposerType> {
    public constructor(private params: AddItemToTradeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.itemId,
        ];
    }
}
