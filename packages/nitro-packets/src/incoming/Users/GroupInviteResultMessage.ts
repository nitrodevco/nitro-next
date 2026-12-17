// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownMessageEvent_5ba282`: the answer to an invitation the user sent.
 * The header is the port's own (7766).
 */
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
