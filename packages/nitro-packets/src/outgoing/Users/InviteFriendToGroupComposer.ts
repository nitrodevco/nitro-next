// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_edd5cc`: invites a friend from the invite friends window.
 * The header is the port's own (7766).
 */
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
