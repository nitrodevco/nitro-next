// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The inventory's By Room tab asking which rooms the user's furniture stands in, answered by
 * `FurniByRoomInventoryMessage`. The packet export files it under the old name
 * `RequestFurniInventoryWhenNotInRoomComposer` (no values). The header is the port's own (7720),
 * which only a server that has it answers.
 */
export type RequestFurniByRoomComposerType = object;

export class RequestFurniByRoomComposer implements IOutgoingPacket<RequestFurniByRoomComposerType> {
    public constructor(private params: RequestFurniByRoomComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
