// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RentableSpaceStatusComposerType = {
    /** The rentable space in the room. */
    objectId: number;
};

export class RentableSpaceStatusComposer implements IOutgoingPacket<RentableSpaceStatusComposerType> {
    public constructor(private params: RentableSpaceStatusComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
