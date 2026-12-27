// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RequestRoomPropertySetComposerType = {
    /** The paper's strip id (`FurnitureItem.id`). */
    itemId: number;
};

/**
 * Applies a wallpaper, floor or landscape to the room the user is in. Sent instead of starting a
 * placement, because those categories are not placed on a tile.
 */
export class RequestRoomPropertySetComposer implements IOutgoingPacket<RequestRoomPropertySetComposerType> {
    public constructor(private params: RequestRoomPropertySetComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.itemId,
        ];
    }
}
