// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type GuildMemberMgmtFailedMessageType = {
    guildId: number;
    /** `group.membermgmt.fail.<reason>`. */
    reason: number;
};

/** The client alerts, then reloads the open page. */
export class GuildMemberMgmtFailedMessage implements IIncomingPacket<GuildMemberMgmtFailedMessageType> {
    public parse(wrapper: IMessageDataWrapper): GuildMemberMgmtFailedMessageType {
        return {
            guildId: wrapper.readInt(),
            reason: wrapper.readInt(),
        };
    }
}
