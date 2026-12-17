// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_b2596a`: invites a user in the room to the room's own group (`groups/invite-room/<id>`).
 * The header is the port's own (7767).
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
