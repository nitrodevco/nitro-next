// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { HabboGroupEntryDataParser, IHabboGroupEntryData } from '../Data/HabboGroupEntryDataParser';

export type GuildMembershipsMessageType = {
    /** The groups the user is a member of. */
    guilds: IHabboGroupEntryData[];
};

/** The answer to `GetGuildMembershipsComposer`. */
export class GuildMembershipsMessage implements IIncomingPacket<GuildMembershipsMessageType> {
    public parse(wrapper: IMessageDataWrapper): GuildMembershipsMessageType {
        return {
            guilds: ParseArray(wrapper, HabboGroupEntryDataParser),
        };
    }
}
