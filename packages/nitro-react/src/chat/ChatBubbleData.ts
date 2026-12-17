import { IVector3D, RoomChatTypeEnum } from '@nitrodevco/nitro-api';
import { IChatLink } from '@nitrodevco/nitro-packets';

/**
 * One chat message as the room store keeps it (the Flash `ChatItem`) - everything a
 * `ChatBubble` needs to draw itself. Immutable: the text rewrites the Flash factory did
 * (escaping, localised special types, colour prefixes) happen while rendering instead.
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
    /** Where the speaker's room object stood when they spoke - a copy (Flash `ChatItem.userLocation`); the pointer falls back to it once they are gone. */
    userLocation: IVector3D | undefined;
    /** Arrival time, nudged by one per message that shares a millisecond so ordering stays strict. */
    timestamp: number;
    /** Hand item id, remaining mute seconds, the giver's object id ... - the `extraParam` of the special chat types. */
    extraParam: number;
    /** `ChatItem.chatBubbleWidthOverride`: the width the server forces for the line (a wired message's); unset or -1, the viewer's setting. */
    chatBubbleWidthOverride?: number;
    /** The wired speech visibility mark's colour (build 140), an index of `SPEECH_VISIBILITY_COLORS`; unset or -1, the line has none. */
    speechVisibilityColor?: number;
    /** `ChatItem.hideUsername`: the server asked for no `name: ` prefix (a wired bot that hides its name). */
    hideUsername?: boolean;
    /** `ChatItem.hasCustomLocation`: the chat named its tile, so the bubble stays there rather than following a unit. */
    hasCustomLocation?: boolean;
    /** Overrides for game chat: a fixed colour, an on-screen x rather than a room location, a figure / name that isn't in the room. */
    forcedColor?: number;
    forcedScreenLocationX?: number;
    forcedFigure?: string;
    forcedUserName?: string;
    /**
     * The chat history's own device: `forcedFigure` / `forcedUserName` are the speaker's, kept as the
     * history outlives the room's user list, not a forced item's. The line is the speaker's, coloured
     * as `getHistoryLineEntry` colours a user's.
     */
    keptSpeaker?: boolean;
}

let nextChatBubbleId = 1;

export const createChatBubbleId = (): number => nextChatBubbleId++;
