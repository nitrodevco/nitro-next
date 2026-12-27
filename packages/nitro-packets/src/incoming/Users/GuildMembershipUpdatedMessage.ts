// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IMemberData, MemberDataParser } from '../Data/MemberDataParser';

export type GuildMembershipUpdatedMessageType = {
    guildId: number;
    /** The member's new row, which replaces the old one in the page being shown. */
    member: IMemberData;
};

export class GuildMembershipUpdatedMessage implements IIncomingPacket<GuildMembershipUpdatedMessageType> {
    public parse(wrapper: IMessageDataWrapper): GuildMembershipUpdatedMessageType {
        return {
            guildId: wrapper.readInt(),
            member: MemberDataParser(wrapper),
        };
    }
}
