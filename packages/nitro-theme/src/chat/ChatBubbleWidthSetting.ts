/** The wrap width of a chat line: what the room's bubble width setting, or the line itself, asks for. */
import { RoomChatBubbleWidthType } from '@nitrodevco/nitro-api';

import { CHAT_BUBBLE_WIDTH_NORMAL, CHAT_BUBBLE_WIDTH_THIN, CHAT_BUBBLE_WIDTH_WIDE } from './ChatConstants';

/** `ChatBubbleWidth.accordingToRoomChatSetting`: 0 is wide, 1 normal, 2 thin; anything else normal. */
export const chatBubbleWidthFromSetting = (setting: RoomChatBubbleWidthType): number => {
    switch (setting) {
        case RoomChatBubbleWidthType.Wide:
            return CHAT_BUBBLE_WIDTH_WIDE;
        case RoomChatBubbleWidthType.Normal:
            return CHAT_BUBBLE_WIDTH_NORMAL;
        case RoomChatBubbleWidthType.Thin:
            return CHAT_BUBBLE_WIDTH_THIN;
    }

    return CHAT_BUBBLE_WIDTH_NORMAL;
};

/** `ChatItem.chatBubbleWidthOverride`'s default: the line leaves its width to the viewer's setting. */
export const NO_CHAT_BUBBLE_WIDTH_OVERRIDE = -1;

/** `PooledChatBubble.recreate`: the width the line is sent with (a wired message's), else the viewer's own setting. */
export const chatBubbleWidthFor = (override: number, setting: RoomChatBubbleWidthType): number => chatBubbleWidthFromSetting((override !== NO_CHAT_BUBBLE_WIDTH_OVERRIDE) ? override : setting);
