import { IVector3D, RoomChatTypeEnum } from '@nitrodevco/nitro-api';
import { IChatLink } from '@nitrodevco/nitro-packets';

/**
 * One chat message as the room store keeps it (`ChatItem`). Immutable: escaping, localised special
 * types and colour prefixes happen while rendering instead.
 */
export interface ChatBubbleData {
    id: number;
    roomId: number;
    /** The speaker's room object id (the Flash "user index"). */
    objectId: number;
    text: string;
    chatType: RoomChatTypeEnum;
    styleId: number;
    links: IChatLink[];
    /**
     * Where the speaker's room object stood when they spoke (a copy); the pointer falls back to it
     * once they are gone.
     */
    userLocation: IVector3D | undefined;
    /** Arrival time, nudged by one per message that shares a millisecond so ordering stays strict. */
    timestamp: number;
    /**
     * The `extraParam` of the special chat types: hand item id, remaining mute seconds, the giver's
     * object id and so on.
     */
    extraParam: number;
    /** The width the server forces for the line (a wired message's); unset or -1, the viewer's setting. */
    chatBubbleWidthOverride?: number;
    /**
     * The wired speech visibility mark's colour, an index of `SPEECH_VISIBILITY_COLORS`; unset or
     * -1, the line has none.
     */
    speechVisibilityColor?: number;
    /** The server asked for no `name: ` prefix (a wired bot that hides its name). */
    hideUsername?: boolean;
    /** The chat named its tile, so the bubble stays there rather than following a unit. */
    hasCustomLocation?: boolean;
    /** Overrides for game chat: a fixed colour, an on-screen x rather than a room location, a figure / name that isn't in the room. */
    forcedColor?: number;
    forcedScreenLocationX?: number;
    forcedFigure?: string;
    forcedUserName?: string;
    /**
     * For chat history: `forcedFigure` / `forcedUserName` are the speaker's own, kept because the
     * history outlives the room's user list. The line is coloured as a user's.
     */
    keptSpeaker?: boolean;
}

let nextChatBubbleId = 1;

export const createChatBubbleId = (): number => nextChatBubbleId++;
