// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ChangeQueueComposerType = {
    /** A `RoomQueueTargetType` - which line to move into. */
    target: number;
};

export class ChangeQueueComposer implements IOutgoingPacket<ChangeQueueComposerType> {
    public constructor(private params: ChangeQueueComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.target,
        ];
    }
}
