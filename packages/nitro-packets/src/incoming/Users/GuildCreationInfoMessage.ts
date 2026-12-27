// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { IRoomEntryData } from '../Catalog/RoomAdPurchaseInfoEventMessage';
import { GuildBadgeSettingsParser, IGuildBadgeSettings } from '../Data/GuildBadgeSettingsParser';

/**
 * What the creation wizard starts from. `exists` is false, which is how the management window tells
 * creating from editing, and every group field is the empty default rather than a wire value.
 */
export interface IGuildCreationData {
    costInCredits: number;
    /** The rooms the user owns, one of which becomes the group's base. */
    ownedRooms: IRoomEntryData[];
    /** The badge the wizard opens with. */
    badgeSettings: IGuildBadgeSettings[];
}

export type GuildCreationInfoMessageType = {
    data: IGuildCreationData;
};

/** The answer to `GetGuildCreationInfoComposer`. */
export class GuildCreationInfoMessage implements IIncomingPacket<GuildCreationInfoMessageType> {
    public parse(wrapper: IMessageDataWrapper): GuildCreationInfoMessageType {
        return {
            data: {
                costInCredits: wrapper.readInt(),
                ownedRooms: ParseArray(wrapper, wrapper => ({
                    roomId: wrapper.readInt(),
                    roomName: wrapper.readString(),
                    hasControllers: wrapper.readBoolean(),
                })),
                badgeSettings: ParseArray(wrapper, GuildBadgeSettingsParser),
            },
        };
    }
}
