// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type GuildMemberFurniCountInHQMessageType = {
    userId: number;
    /** How much of the user's furniture stands in the group's base room - named in the kick confirmation. */
    furniCount: number;
};

/** The answer to `GetMemberGuildItemCountComposer`, asked before kicking. */
export class GuildMemberFurniCountInHQMessage implements IIncomingPacket<GuildMemberFurniCountInHQMessageType> {
    public parse(wrapper: IMessageDataWrapper): GuildMemberFurniCountInHQMessageType {
        return {
            userId: wrapper.readInt(),
            furniCount: wrapper.readInt(),
        };
    }
}
