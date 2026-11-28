// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The composer build 116's export files under the old name `RequestFurniInventoryWhenNotInRoomComposer`
 * (no values; the real one of that name is its renumbered `UnknownClass_84c435`): the inventory's
 * `furni_by_room` tab asking which rooms the user's furniture stands in
 * (`UnknownClass_8f8603.unk_3f9094`), answered by `FurniByRoomInventoryMessage`. The header is the
 * port's own (7720), which only a server that has it answers.
 */
export type RequestFurniByRoomComposerType = object;

export class RequestFurniByRoomComposer implements IOutgoingPacket<RequestFurniByRoomComposerType> {
    public constructor(private params: RequestFurniByRoomComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
