// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The composer build 116's export files under the old name `RequestRoomPropertySet` (one int; the
 * real one of that name is its renumbered `UnknownClass_311611`): the inventory's `furni_by_room`
 * tab taking all of the user's furniture back from a room (`UnknownClass_8f8603.unk_f92b0c`),
 * answered by `PickUpAllItemsFromRoomResultMessage`. The header is the port's own (7721), which
 * only a server that has it answers.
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
