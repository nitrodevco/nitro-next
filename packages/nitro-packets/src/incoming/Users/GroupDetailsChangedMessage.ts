// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type GroupDetailsChangedMessageType = {
    groupId: number;
};

/**
 * A group the client is showing changed on the server. A window that displays it asks again with
 * `GetHabboGroupDetailsComposer(groupId, false)`.
 */
export class GroupDetailsChangedMessage implements IIncomingPacket<GroupDetailsChangedMessageType> {
    public parse(wrapper: IMessageDataWrapper): GroupDetailsChangedMessageType {
        return {
            groupId: wrapper.readInt(),
        };
    }
}
