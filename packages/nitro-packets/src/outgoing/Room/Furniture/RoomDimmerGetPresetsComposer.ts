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
