/**
 * The text of the special chat types and the html a chat bubble's text field is given. The size and
 * place of every part are nitro-theme's `computeChatBubbleLayout`.
 */
import { RoomChatTypeEnum } from '@nitrodevco/nitro-api';
import { IChatLink } from '@nitrodevco/nitro-packets';
import { applyChatColourToChat, applyChatMarkupToElements, escapeChatMarkup, escapeChatTableTabMarker, hasChatTableTabMarkup } from '@nitrodevco/nitro-theme/chat';

import { toCssHexColor } from '#base/utils';

import { ChatBubbleData } from './ChatBubbleData';
import { chatBubbleTheme, themedChatBubbleLine } from './chatBubbleTheme';
import { IChatStyle } from './ChatStyle';

export type ChatLocalizer = (key: string, defaultValue?: string, replacements?: Record<string, string>) => string;

/**
 * The style's text size times the chat font size scale, 12 when the style has none, never under 1.
 * Nothing else in the format is scaled. A fractional result (13.8, 15.6) is kept as it is: the exact
 * renderer takes whole sizes only, so such a bubble draws in the browser's text, as it does in
 * Habbo's JavaScript client.
 */
export const scaleChatFontSize = (fontSize: number | undefined, fontSizeScale: number): number => Math.max(1, (fontSize ?? 12) * fontSizeScale);

/** The one special system chat type with content. */
const SPECIAL_SYSTEM_CHAT_67 = 67;
const SPECIAL_SYSTEM_CHAT_67_TEXT = '<b>6666666...  77777777777777...</b>';

/** The special chat types become a localised sentence about the speaker. */
export const resolveChatBubbleText = (data: ChatBubbleData, userName: string, localize: ChatLocalizer): string => {
    switch (data.chatType) {
        case RoomChatTypeEnum.Respect:
            return localize('widgets.chatbubble.respect', '', { username: userName });
        case RoomChatTypeEnum.PetRespect:
            return localize('widget.chatbubble.petrespect', '', { petname: userName });
        case RoomChatTypeEnum.PetTreat:
            return localize('widget.chatbubble.pettreat', '', { petname: userName });
        case RoomChatTypeEnum.HandItem: {
            const handItem = localize(`handitem${data.extraParam}`, `handitem${data.extraParam}`);

            return localize('widget.chatbubble.handitem', '', { username: userName, handitem: handItem });
        }
        // `:ping`'s round trip in ms, -1 before the first answer. Not localised in Flash either.
        case RoomChatTypeEnum.Ping:
            return (data.extraParam >= 0) ? `Ping: ${data.extraParam} ms` : 'Ping: measuring...';
        // Only special system type 67 says anything, in its own html; any other is empty.
        case RoomChatTypeEnum.SpecialSystem:
            return (data.extraParam === SPECIAL_SYSTEM_CHAT_67) ? SPECIAL_SYSTEM_CHAT_67_TEXT : '';
        case RoomChatTypeEnum.MuteRemaining: {
            const total = data.extraParam;
            const seconds = String(total % 60);
            const minutes = String((total > 0) ? Math.floor((total % 3600) / 60) : 0);
            const hours = String((total > 0) ? Math.floor(total / 3600) : 0);

            return localize('widget.chatbubble.mutetime', '', { hours, minutes, seconds });
        }
    }

    return data.text;
};

export interface ChatBubbleMarkup {
    markup: string;
    /** Italic (respects, hand items ...) text is drawn at 60% alpha. */
    alpha: number;
    /** A notification style's text with `[a]` columns, for `ChatTabLayout`. */
    tableTabs: boolean;
}

/**
 * Angle brackets and numeric entities are escaped unless the style allows html or the text is the
 * client's own html (a special system chat, which Flash fills in after the escaping). Then come
 * `[b]`/`[red]` markup for notification styles, the `@colour@` prefix, the `<b>name: </b>` prefix
 * (left out when the line hides its speaker's name), bold shouts, italic system lines and links in
 * place of `{n}`.
 */
export const buildChatBubbleMarkup = (text: string, userName: string, chatType: RoomChatTypeEnum, style: IChatStyle, links: IChatLink[], hideUsername: boolean = false): ChatBubbleMarkup => {
    if (!style.allowHTML && (chatType !== RoomChatTypeEnum.SpecialSystem)) {
        text = escapeChatMarkup(text);
        // The second pattern takes decimal digits only, as Flash's does, so hex digits past 9
        // survive it.
        text = text.replace(/&#[0-9]+;/g, '').replace(/&#x[0-9]+;/g, '');
    }

    const tableTabs = style.isNotification && hasChatTableTabMarkup(text);

    if (style.isNotification) text = applyChatMarkupToElements(text, style.textColor, tableTabs);

    text = applyChatColourToChat(text, style.textColor);

    const isSpeak = (chatType === RoomChatTypeEnum.Speak);
    const isShout = (chatType === RoomChatTypeEnum.Shout);
    const isItalic = (!isSpeak && !isShout && !style.isAnonymous);
    const showName = !style.isAnonymous && !hideUsername;
    const name = tableTabs ? escapeChatTableTabMarker(userName) : userName;
    // Not Flash's: a theme's `chat.bubbles` lines style the name and the message each on its own.
    const line = isItalic ? 'whisper' : (isShout ? 'shout' : 'talk');
    const lineTheme = chatBubbleTheme()?.lines?.[line];
    const themed = lineTheme ? themedChatBubbleLine(showName ? name : undefined, text, line, lineTheme) : undefined;

    let markup = themed?.markup ?? ((isItalic ? '<i>' : '') + (showName ? `<b>${name}: </b>` : '') + (isShout ? '<b>' : '') + text + (isShout ? '</b>' : '') + (isItalic ? '</i>' : ''));

    for (let i = 0; i < links.length; i++) {
        const url = tableTabs ? escapeChatTableTabMarker(links[i].url) : links[i].url;
        const anchor = `<a href="${url}"><font color="${toCssHexColor(style.linkColor)}"><u>${url}</u></font></a>`;

        markup = markup.replace(`{${i}}`, anchor);
    }

    return { markup, alpha: themed?.alpha ?? (isItalic ? 0.6 : 1), tableTabs };
};

/**
 * The wired speech visibility mark: a small light over the bubble's top left corner on a line only
 * some of the room can read, in the colour the box was set to.
 */
export const SPEECH_VISIBILITY_COLORS: readonly number[] = [ 0x64b5f6, 0x66cdaa, 0xf3c447, 0xb39ddb, 0xef8f8f, 0xf3a261, 0xdd88bc, 0x4fcbd3, 0xe5e9ef ];
