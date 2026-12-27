// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredUpdateRoomComposerType = {
    /** True rolls the room back to its saved state (after a confirm); false only reloads the wired. */
    rollback: boolean;
};

export class WiredUpdateRoomComposer implements IOutgoingPacket<WiredUpdateRoomComposerType> {
    public constructor(private params: WiredUpdateRoomComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.rollback,
        ];
    }
}
