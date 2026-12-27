// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RoomDimmerGetPresetsComposerType = {
    /** The dimmer's own object id, not the room's. */
    objectId: number;
};

export class RoomDimmerGetPresetsComposer implements IOutgoingPacket<RoomDimmerGetPresetsComposerType> {
    public constructor(private params: RoomDimmerGetPresetsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
