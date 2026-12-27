// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UnbanUserFromRoomComposerType = {
    userId: number;
    roomId: number;
};

export class UnbanUserFromRoomComposer implements IOutgoingPacket<UnbanUserFromRoomComposerType> {
    public constructor(private params: UnbanUserFromRoomComposerType) { }

    public compose(): (number | string | boolean)[] {
        // The user comes first, not the room.
        return [
            this.params.userId,
            this.params.roomId,
        ];
    }
}
