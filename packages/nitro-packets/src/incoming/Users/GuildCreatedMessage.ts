// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type GuildCreatedMessageType = {
    /** The room the new group took as its base - Flash walks to it when it is not the room being visited. */
    baseRoomId: number;
    groupId: number;
};

/** The answer to `CreateGuildComposer`. */
export class GuildCreatedMessage implements IIncomingPacket<GuildCreatedMessageType> {
    public parse(wrapper: IMessageDataWrapper): GuildCreatedMessageType {
        return {
            baseRoomId: wrapper.readInt(),
            groupId: wrapper.readInt(),
        };
    }
}
