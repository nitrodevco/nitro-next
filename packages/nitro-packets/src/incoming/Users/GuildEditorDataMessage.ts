// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { BadgePartDataParser, IBadgePartData } from '../Data/BadgePartDataParser';
import { GuildColorDataParser, IGuildColorData } from '../Data/GuildColorDataParser';

/**
 * The badge parts and colour palettes the badge editor draws from. Sent once per session: the client
 * asks for it only while it is null.
 */
export interface IGuildEditorData {
    /** The base shapes - layer 0 of the badge. */
    baseParts: IBadgePartData[];
    /** The symbols layers 1-4 may carry. */
    layerParts: IBadgePartData[];
    /** The palette every badge layer is tinted from. */
    badgeColors: IGuildColorData[];
    guildPrimaryColors: IGuildColorData[];
    guildSecondaryColors: IGuildColorData[];
}

export type GuildEditorDataMessageType = {
    data: IGuildEditorData;
};

/** The answer to `GetGuildEditorDataComposer`. */
export class GuildEditorDataMessage implements IIncomingPacket<GuildEditorDataMessageType> {
    public parse(wrapper: IMessageDataWrapper): GuildEditorDataMessageType {
        return {
            data: {
                baseParts: ParseArray(wrapper, BadgePartDataParser),
                layerParts: ParseArray(wrapper, BadgePartDataParser),
                badgeColors: ParseArray(wrapper, GuildColorDataParser),
                guildPrimaryColors: ParseArray(wrapper, GuildColorDataParser),
                guildSecondaryColors: ParseArray(wrapper, GuildColorDataParser),
            },
        };
    }
}
