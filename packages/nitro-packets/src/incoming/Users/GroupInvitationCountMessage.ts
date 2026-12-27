// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** How many invitations to groups wait for the user. The header is the port's own (7763). */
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
