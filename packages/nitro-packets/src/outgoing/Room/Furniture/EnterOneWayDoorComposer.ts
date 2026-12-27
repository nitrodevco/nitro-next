// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type EnterOneWayDoorComposerType = {
    objectId: number;
};

/** Asks to walk through a one-way door. */
export class EnterOneWayDoorComposer implements IOutgoingPacket<EnterOneWayDoorComposerType> {
    public constructor(private params: EnterOneWayDoorComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
