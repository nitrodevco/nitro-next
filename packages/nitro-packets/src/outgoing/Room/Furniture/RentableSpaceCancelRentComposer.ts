// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RentableSpaceCancelRentComposerType = {
    /** The rentable space in the room. */
    objectId: number;
};

export class RentableSpaceCancelRentComposer implements IOutgoingPacket<RentableSpaceCancelRentComposerType> {
    public constructor(private params: RentableSpaceCancelRentComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
