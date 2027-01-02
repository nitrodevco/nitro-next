import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RoomDimmerChangeStateComposerType = {
    objectId: number;
};

export class RoomDimmerChangeStateComposer implements IOutgoingPacket<RoomDimmerChangeStateComposerType> {
    public constructor(private params: RoomDimmerChangeStateComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
