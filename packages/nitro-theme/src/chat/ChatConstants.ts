/**
 * The free-flow chat's numeric constants: the flow stage's scroll step and collision slack,
 * `ChatBubbleWidth` - the wrap widths the bubble-width setting chooses between
 * (`ChatBubbleWidthSetting.ts`) - the height a bubble is capped at, and the chat font size setting
 * (`HabboFreeFlowChat.chatFontSizeMode` / `chatFontSizeScale`, and
 * `ChatStyleSelector.FONT_SIZE_LABELS`). The font size tables are held to Flash by
 * `drift/constants.py`.
 *
 * Imports nothing: nitro-api's index would bring the room engine into Nitro Studio's chat bubble page.
 */

/** `ChatFlowStage._Str_7698`: how many pixels every bubble scrolls up per cycle. */
export const CHAT_FLOW_SCROLL_UP_STEP = 19;

/** `ChatBubbleSimulationEntity._Str_13872`: the slack taken off a bubble's height for collision purposes. */
export const CHAT_BUBBLE_HEIGHT_PADDING = 10;

/** `ChatBubbleWidth.NORMAL / THIN / WIDE` - the wrap width the bubble-width setting maps to. */
export const CHAT_BUBBLE_WIDTH_NORMAL = 350;
export const CHAT_BUBBLE_WIDTH_THIN = 240;
export const CHAT_BUBBLE_WIDTH_WIDE = 2000;

/** `PooledChatBubble.MAX_HEIGHT` - a non-system bubble never grows taller than this times the chat font size scale; longer text is clipped. */
export const CHAT_BUBBLE_MAX_TEXT_HEIGHT = 108;

/** `int(108 * freeFlowChat.chatFontSizeScale)`: the height cap `PooledChatBubble.recreate` and `displayedHeight` work with. */
export const chatBubbleMaxHeight = (fontSizeScale: number): number => Math.trunc(CHAT_BUBBLE_MAX_TEXT_HEIGHT * fontSizeScale);

/** `HabboFreeFlowChat.clampChatFontSizeMode` / `ChatStyleSelector.clampFontSize`: the modes run 0 (S) to 4 (XXL). */
export const CHAT_FONT_SIZE_MODE_MIN = 0;
export const CHAT_FONT_SIZE_MODE_MAX = 4;

/** `ChatStyleSelector.FONT_SIZE_LABELS` - the captions of the style menu's `font_size_list`, one per mode. */
export const CHAT_FONT_SIZE_LABELS = [ 'S', 'M', 'L', 'XL', 'XXL' ];

/** `HabboFreeFlowChat.chatFontSizeScale`, indexed by mode: 1 -> 1.15, 2 -> 1.3, 3 -> 1.5, 4 -> 1.75, anything else 1. */
export const CHAT_FONT_SIZE_SCALES = [ 1, 1.15, 1.3, 1.5, 1.75 ];

/** `HabboFreeFlowChat.clampChatFontSizeMode`: below 0 is 0, above 4 is 4. */
export const clampChatFontSizeMode = (mode: number): number => {
    if (mode < CHAT_FONT_SIZE_MODE_MIN) return CHAT_FONT_SIZE_MODE_MIN;

    if (mode > CHAT_FONT_SIZE_MODE_MAX) return CHAT_FONT_SIZE_MODE_MAX;

    return mode;
};

/** `HabboFreeFlowChat.chatFontSizeScale` - what a bubble's font size and height cap are multiplied by. */
export const chatFontSizeScale = (mode: number): number => CHAT_FONT_SIZE_SCALES[mode] ?? 1;

/** The room a one-line bubble has for a face: its height, and twice the 13px its face is centred on (`faceXY`), as Habbo's own styles have it. */
const CHAT_FACE_MAX_WIDTH = 26;
const CHAT_FACE_MAX_HEIGHT = 24;

/**
 * How much a pet's face of this size is reduced for a bubble. A face keeps its size, and loses its top rows
 * to a bubble it is a little too tall for (a lion's, a rabbit's, a horse's), as any face does. One the
 * bubble would cut half of or more is a whole animal (a cow, a dragon, a monkey), whose legs alone would
 * be left: that is reduced until all of it fits.
 */
export const chatPetFaceScale = (width: number, height: number): number => ((height < (CHAT_FACE_MAX_HEIGHT * 2))
    ? 1
    : Math.min(CHAT_FACE_MAX_WIDTH / width, CHAT_FACE_MAX_HEIGHT / height));
