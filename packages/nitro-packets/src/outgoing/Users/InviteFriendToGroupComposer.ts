// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Invites a friend from the invite friends window. The header is the port's own (7766). */
export type InviteFriendToGroupComposerType = {
    groupId: number;
    userId: number;
};

export class InviteFriendToGroupComposer implements IOutgoingPacket<InviteFriendToGroupComposerType> {
    public constructor(private params: InviteFriendToGroupComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.userId,
        ];
    }
}
