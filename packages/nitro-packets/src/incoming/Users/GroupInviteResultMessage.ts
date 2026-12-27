// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The answer to an invitation the user sent. The header is the port's own (7766). */
export type GroupInviteResultMessageType = {
    groupId: number;
    userId: number;
    /** 0 sent, 12 already invited, else the reason (`groups.invite_friends.result.<n>`). */
    resultCode: number;
};

export class GroupInviteResultMessage implements IIncomingPacket<GroupInviteResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): GroupInviteResultMessageType {
        return {
            groupId: wrapper.readInt(),
            userId: wrapper.readInt(),
            resultCode: wrapper.readInt(),
        };
    }
}
