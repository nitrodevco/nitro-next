import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type GuildMembershipRejectedMessageType = {
    guildId: number;
    userId: number;
};

/** The members window reloads the open page. */
export class GuildMembershipRejectedMessage implements IIncomingPacket<GuildMembershipRejectedMessageType> {
    public parse(wrapper: IMessageDataWrapper): GuildMembershipRejectedMessageType {
        return {
            guildId: wrapper.readInt(),
            userId: wrapper.readInt(),
        };
    }
}
