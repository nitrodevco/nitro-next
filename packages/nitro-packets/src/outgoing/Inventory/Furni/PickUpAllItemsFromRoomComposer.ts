// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The inventory's By Room tab taking all of the user's furniture back from a room, answered by
 * `PickUpAllItemsFromRoomResultMessage`. The packet export files it under the old name
 * `RequestRoomPropertySet` (one int). The header is the port's own (7721), which only a server that
 * has it answers.
 */
export type PickUpAllItemsFromRoomComposerType = {
    roomId: number;
};

export class PickUpAllItemsFromRoomComposer implements IOutgoingPacket<PickUpAllItemsFromRoomComposerType> {
    public constructor(private params: PickUpAllItemsFromRoomComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.roomId,
        ];
    }
}
