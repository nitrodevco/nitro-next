// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RentableSpaceRentComposerType = {
    /** The rentable space in the room. */
    objectId: number;
};

export class RentableSpaceRentComposer implements IOutgoingPacket<RentableSpaceRentComposerType> {
    public constructor(private params: RentableSpaceRentComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
