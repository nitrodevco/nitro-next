/**
 * What goes into a chat bubble, as the Flash `ChatBubbleFactory` and `PooledChatBubble.recreate`
 * worked it out: the text of the special chat types, the html the text field is given, and the
 * size and placement of every part (background, emblem, pointer, face, text, clip).
 */
import { RoomChatTypeEnum } from '@nitrodevco/nitro-api';
import { IChatLink } from '@nitrodevco/nitro-packets';
import { applyChatColourToChat, applyChatMarkupToElements, escapeChatMarkup, escapeChatTableTabMarker, hasChatTableTabMarkup } from '@nitrodevco/nitro-theme/chat';
import { Rectangle, Texture } from 'pixi.js';

import { toCssHexColor } from '#base/utils';

import { ChatBubbleData } from './ChatBubbleData';
import { chatBubbleTheme, themedChatBubbleLine } from './chatBubbleTheme';
import { IChatStyle } from './ChatStyle';

export type ChatLocalizer = (key: string, defaultValue?: string, replacements?: Record<string, string>) => string;

/** `PooledChatBubble.MAX_HEIGHT` - a non-system bubble never grows taller than this times the chat font size scale; longer text is clipped. */
export const CHAT_BUBBLE_MAX_TEXT_HEIGHT = 108;

/** `int(108 * freeFlowChat.chatFontSizeScale)`: the height cap `PooledChatBubble.recreate` and `displayedHeight` work with. */
export const chatBubbleMaxHeight = (fontSizeScale: number): number => Math.trunc(CHAT_BUBBLE_MAX_TEXT_HEIGHT * fontSizeScale);

/**
 * `PooledChatBubble.createScaledTextFormat`: the style's text size times the chat font size scale,
 * 12 when the style has none, never under 1. Nothing else in the format is scaled - not the
 * leading, the margins or the wrap width. A fractional result (13.8, 15.6) is kept as it is:
 * the exact renderer takes whole sizes only, so such a bubble draws in the browser's text, as it
 * does in Sulake's own JavaScript client (`TextField` hands the size on unrounded).
 */
export const scaleChatFontSize = (fontSize: number | undefined, fontSizeScale: number): number => Math.max(1, (fontSize ?? 12) * fontSizeScale);
/** `PooledChatBubble`'s pointer margins - how far inside the bubble's left / right edge the pointer stays, unless the style's `pointerXMargins` says otherwise. */
export const CHAT_BUBBLE_POINTER_DEFAULT_MARGIN_LEFT = 28;
export const CHAT_BUBBLE_POINTER_DEFAULT_MARGIN_RIGHT = 15;

/** `ChatBubbleFactory.applySpecialChatContent`: the one special system chat type with content, and what it says. */
const SPECIAL_SYSTEM_CHAT_67 = 67;
const SPECIAL_SYSTEM_CHAT_67_TEXT = '<b>6666666...  77777777777777...</b>';

/** The Flash factory's text rewrites: the special chat types become a localised sentence about the speaker. */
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
        // `:ping`'s round trip in ms, -1 before the first answer - not localised in Flash either.
        case RoomChatTypeEnum.Ping:
            return (data.extraParam >= 0) ? `Ping: ${data.extraParam} ms` : 'Ping: measuring...';
        // `applySpecialChatContent`: only special system type 67 says anything, and in plain text; any other is empty.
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
    /** `ChatItem.tableTabMarkupEnabled`: a notification style's text with `[a]` columns, for `ChatTabLayout`. */
    tableTabs: boolean;
}

/**
 * `HabboFreeFlowChat.fixHtml` then `PooledChatBubble.recreate`'s html: angle brackets and
 * numeric entities escaped unless the style allows html, `[b]`/`[red]` markup for notification
 * styles, the `@colour@` prefix, then the `<b>name: </b>` prefix (left out when the line hides its
 * speaker's name - `ChatItem.hideUsername`), bold shouts, italic system lines and links in place of `{n}`.
 */
export const buildChatBubbleMarkup = (text: string, userName: string, chatType: RoomChatTypeEnum, style: IChatStyle, links: IChatLink[], hideUsername: boolean = false): ChatBubbleMarkup => {
    if (!style.allowHTML) {
        text = escapeChatMarkup(text);
        // Flash's second pattern is `&#x[0-9]+;` - hex digits past 9 survive it.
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
        // `<a href="url">url</a>`, in the style's link colour, underlined.
        const anchor = `<a href="${url}"><font color="${toCssHexColor(style.linkColor)}"><u>${url}</u></font></a>`;

        markup = markup.replace(`{${i}}`, anchor);
    }

    return { markup, alpha: themed?.alpha ?? (isItalic ? 0.6 : 1), tableTabs };
};

/**
 * The wired speech visibility mark (build 140's `UnknownDisplayObject_b03ae7`): a small light over the
 * bubble's top left corner on a line only some of the room can read, in the colour the box was set to.
 */
export const SPEECH_VISIBILITY_COLORS: readonly number[] = [ 0x64b5f6, 0x66cdaa, 0xf3c447, 0xb39ddb, 0xef8f8f, 0xf3a261, 0xdd88bc, 0x4fcbd3, 0xe5e9ef ];
const SPEECH_VISIBILITY_MARK_X = -3;
const SPEECH_VISIBILITY_MARK_Y = -2;

export interface ChatBubbleLayout {
    /** The nine-sliced background's size. */
    width: number;
    height: number;
    /** The art's full extent, pointer and face included (Flash `Sprite.width/height`). */
    bubbleWidth: number;
    bubbleHeight: number;
    /** `PooledChatBubble.displayedHeight`: the extent capped at `int(108 * chatFontSizeScale)`, system styles excepted. */
    limitedHeight: number;
    textX: number;
    textY: number;
    /** Text taller than the height cap is clipped to this box (at `textX`/`textY`). */
    clip: { width: number; height: number } | undefined;
    pointerY: number | undefined;
    /** `getPointerLeftMargin(28)` / `getPointerRightMargin(15)` - the pointer's x is clamped to `[left, width - right]`. */
    pointerMarginLeft: number;
    pointerMarginRight: number;
    face: { x: number; y: number; width: number; height: number; cropTop: number } | undefined;
    /** The style's emblem - its multi-line variant once the text wraps - drawn over the background. */
    emblem: { texture: Texture; x: number; y: number } | undefined;
    /** The speech visibility mark, which sticks out of the bubble's corner: its place is negative. */
    mark: { x: number; y: number } | undefined;
    /** `ChatBubble.overlap`: the style's, its top lowered by what the mark sticks out above the bubble. */
    overlap: Rectangle;
}

export interface ChatBubbleLayoutInput {
    style: IChatStyle;
    textWidth: number;
    textHeight: number;
    /** `TextField.numLines`: more than one picks the style's multi-line emblem. */
    lineCount: number;
    /** The wrap width the room's bubble-width setting maps to. */
    maxWidth: number;
    minHeight?: number;
    pointerHeight: number;
    faceWidth?: number;
    faceHeight?: number;
    /** `chatFontSizeScale` when the bubble was built - it sets the height cap `recreate` works with. */
    fontSizeScale: number;
    /**
     * `chatFontSizeScale` now: `displayedHeight` reads the component's scale each time it is
     * asked, so a bubble built before the setting changed is stacked by the new cap.
     */
    displayFontSizeScale: number;
    /** Whether the line has a speech visibility mark. */
    marked?: boolean;
}

/** The size arithmetic of `PooledChatBubble.recreate` - pure, so a bubble can lay itself out in a memo. */
export const computeChatBubbleLayout = ({ style, textWidth, textHeight, lineCount, maxWidth, minHeight = -1, pointerHeight, faceWidth, faceHeight, fontSizeScale, displayFontSizeScale, marked = false }: ChatBubbleLayoutInput): ChatBubbleLayout => {
    const margins = style.textFieldMargins;
    const base = style.getBackgroundTexture();
    const maxHeight = chatBubbleMaxHeight(fontSizeScale);

    let width = Math.min(maxWidth, (textWidth + margins.x) + margins.width);
    // `var height:int`: the exact `textHeight` (13.4 for a line of Ubuntu 12) and the margins, truncated.
    let height = Math.trunc((textHeight + margins.y) + margins.height);

    if (!style.isSystemStyle) height = Math.min(maxHeight, height);

    if (minHeight !== -1) height = Math.max(minHeight, height);

    width = Math.max(width, base.width);
    height = Math.max(height, base.height);

    if (style.usePixelPerfectNineSlice) {
        // `ManualNineSliceSprite.width/height`: whole pixels, never narrower than the fixed borders.
        const borders = style.nineSliceBorders;

        width = Math.max(borders.leftWidth + borders.rightWidth, Math.round(width));
        height = Math.max(borders.topHeight + borders.bottomHeight, Math.round(height));
    }

    // Everything but the face, which a notification style re-centres on this extent afterwards.
    let bubbleWidth = width;
    let bubbleHeight = height;

    const multiline = (lineCount > 1);
    const emblemTexture = style.getEmblem(multiline);
    const emblemOffset = style.getEmblemOffset(multiline);
    const emblem = (emblemTexture && emblemOffset) ? { texture: emblemTexture, x: emblemOffset.x, y: emblemOffset.y } : undefined;

    if (emblem) {
        bubbleWidth = Math.max(bubbleWidth, emblem.x + emblem.texture.width);
        bubbleHeight = Math.max(bubbleHeight, emblem.y + emblem.texture.height);
    }

    let pointerY: number | undefined;

    if (!style.isAnonymous && style.pointerTexture) {
        pointerY = height - style.pointerOffsetY;
        bubbleHeight = Math.max(bubbleHeight, pointerY + pointerHeight);
    }

    const textX = margins.x;
    const textY = margins.y;

    bubbleHeight = Math.max(bubbleHeight, textY + textHeight + margins.height);

    let face: ChatBubbleLayout['face'];

    if (style.faceOffset && faceWidth && faceHeight) {
        // Flash kept the bottom `height` rows of an over-tall head.
        const cropTop = (faceHeight > height) ? (faceHeight - height) : 0;
        const shownHeight = faceHeight - cropTop;
        let x = style.faceOffset.x - (faceWidth / 2);
        let y = Math.max(1, style.faceOffset.y - (shownHeight / 2));

        if (style.isNotification) {
            // Centred on the whole sprite as it stands, face included; half a pixel left; and
            // lifted by half the pointer when there is one (`bot_rentable`).
            const spriteHeight = Math.max(bubbleHeight, y + shownHeight);

            y = Math.max(1, (spriteHeight / 2) - (shownHeight / 2));
            x -= 0.5;

            if (!style.isAnonymous) y -= (pointerHeight / 2) - 1;
        }

        face = { x, y, width: faceWidth, height: shownHeight, cropTop };
        bubbleWidth = Math.max(bubbleWidth, x + faceWidth);
        bubbleHeight = Math.max(bubbleHeight, y + shownHeight);
    }

    const overlap = style.overlap.clone();

    // Added after the face was centred; the sprite's bounds grow by what sticks out.
    if (marked) {
        bubbleWidth -= SPEECH_VISIBILITY_MARK_X;
        bubbleHeight -= SPEECH_VISIBILITY_MARK_Y;
        overlap.y -= SPEECH_VISIBILITY_MARK_Y;
    }

    const clip = (!style.isSystemStyle && (textHeight > maxHeight))
        ? { width: textWidth + 5, height: maxHeight - margins.height }
        : undefined;

    return {
        width,
        height,
        bubbleWidth,
        bubbleHeight,
        limitedHeight: style.isSystemStyle ? bubbleHeight : Math.min(chatBubbleMaxHeight(displayFontSizeScale), bubbleHeight),
        textX,
        textY,
        clip,
        pointerY,
        pointerMarginLeft: style.getPointerLeftMargin(CHAT_BUBBLE_POINTER_DEFAULT_MARGIN_LEFT),
        pointerMarginRight: style.getPointerRightMargin(CHAT_BUBBLE_POINTER_DEFAULT_MARGIN_RIGHT),
        face,
        emblem,
        mark: marked ? { x: SPEECH_VISIBILITY_MARK_X, y: SPEECH_VISIBILITY_MARK_Y } : undefined,
        overlap,
    };
};
