// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownMessageEvent_d28114`: how many invitations to groups wait for the user.
 * The header is the port's own (7763).
 */
export type GroupInvitationCountMessageType = {
    pendingCount: number;
};

export class GroupInvitationCountMessage implements IIncomingPacket<GroupInvitationCountMessageType> {
    public parse(wrapper: IMessageDataWrapper): GroupInvitationCountMessageType {
        return {
            pendingCount: wrapper.readInt(),
        };
    }
}
