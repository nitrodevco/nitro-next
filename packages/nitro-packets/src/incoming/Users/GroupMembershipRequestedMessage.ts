// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IMemberData, MemberDataParser } from '../Data/MemberDataParser';

export type GroupMembershipRequestedMessageType = {
    groupId: number;
    requester: IMemberData;
};

/** Someone asked to join an exclusive group; the members window reloads the open page. */
export class GroupMembershipRequestedMessage implements IIncomingPacket<GroupMembershipRequestedMessageType> {
    public parse(wrapper: IMessageDataWrapper): GroupMembershipRequestedMessageType {
        return {
            groupId: wrapper.readInt(),
            requester: MemberDataParser(wrapper),
        };
    }
}
