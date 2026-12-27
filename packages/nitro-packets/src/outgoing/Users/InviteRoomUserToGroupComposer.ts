// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Invites a user in the room to the room's own group (`groups/invite-room/<id>`). The header is the
 * port's own (7767).
 */
export type InviteRoomUserToGroupComposerType = {
    userId: number;
};

export class InviteRoomUserToGroupComposer implements IOutgoingPacket<InviteRoomUserToGroupComposerType> {
    public constructor(private params: InviteRoomUserToGroupComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.userId,
        ];
    }
}
