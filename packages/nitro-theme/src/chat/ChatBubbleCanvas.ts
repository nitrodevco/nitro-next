import { measureBrowserText, renderBrowserTextCanvas } from '../font/flash-text/browserTextCanvas';
import { layoutFlashTextLines } from '../font/flash-text/flashTextBlock';
import { FlashTextCanvas, renderFlashTextCanvas } from '../font/flash-text/flashTextCanvas';
import { FlashTextFormat, normalizeFlashTextFormat } from '../font/flash-text/flashTextFormat';
import { FlashTextLink, parseFlashTextMarkup, parseFlashTextMarkupWithLinks } from '../font/flash-text/flashTextMarkup';
import { FlashTextRenderer } from '../font/flash-text/FlashTextRenderer';
import { HABBO_TEXT_STYLES } from '../font/flash-text/habboTextStyles';
import { ChatTabMeasureLayout, layoutChatTabs } from './ChatTabLayout';

/**
 * A chat bubble's text on a canvas: escaping a message for the bubble's markup as
 * `HabboFreeFlowChat.fixHtml` does, and rasterising that markup through the Flash text renderer.
 *
 * Its imports are the text renderer's own modules, never `font/flash-text`'s index: that loads the
 * fonts through the asset manager, and with it the room engine and Pixi, which a page that only
 * paints a bubble on a canvas (Nitro Studio's) must not load.
 */
export interface ChatBubbleCanvasRender extends FlashTextCanvas {
    /** `TextField.numLines`. */
    lineCount: number;
    /** Drawn by the Flash text renderer - `false` when it fell back to the browser's text. */
    exact: boolean;
    /** The markup's links (`<a href>`), for `flashTextLinkAtPoint`. */
    links: FlashTextLink[];
}

/**
 * `HabboFreeFlowChat.fixHtml`'s escape: `<` and `>` only. An `&amp;` a user types is read as an
 * entity by the text field, in Flash and here alike.
 */
export const escapeChatMarkup = (text: string): string => text
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** The unwrapped layout `ChatTabLayout.calculateLayout` measures cells in: exact where it can be, else the browser's. */
export const measureChatTabCells = (format: FlashTextFormat): ChatTabMeasureLayout => (markup) => {
    const runs = parseFlashTextMarkup(markup, format);
    const exact = (text: string, runFormat: FlashTextFormat) => FlashTextRenderer.measure(text, runFormat);
    const lines = layoutFlashTextLines(runs, {}, exact);

    if (lines) return { lines, measure: exact };

    const browserLines = layoutFlashTextLines(runs, {}, measureBrowserText);

    return browserLines ? { lines: browserLines, measure: measureBrowserText } : null;
};

/**
 * Rasterises a bubble's html-ish text (`<b>name: </b>message`, `<i>...</i>`, `<font color>`,
 * `<u>`) through the Flash text renderer, the same one every other piece of Habbo text in this
 * client uses, so the chat font is the client's own embedded Ubuntu at the style's size.
 * Word-wrapped at `wrapWidth` like the Flash `TextField` with `wordWrap = true` and a fixed
 * width. A message with a character the captured fonts do not carry is drawn with the browser's
 * canvas text in the same layout instead.
 */
export const renderChatBubbleCanvas = (markup: string, fontFace: string, fontSize: number, color: number, wrapWidth: number, tableTabs: boolean = false, fontSizeScale: number = 1): ChatBubbleCanvasRender | undefined => {
    if (!markup.length) return undefined;

    // `u_chat_speak` is the client's own Ubuntu 12 chat style (kerning, sharpness, thickness);
    // the bubble style's face and size override it where a style asks for something else.
    const format = normalizeFlashTextFormat({ ...HABBO_TEXT_STYLES.u_chat_speak, fontFamily: fontFace, fontSize, color });
    // `ChatTabLayout.apply`: `[a]` columns get tab stops; without them the text is drawn as it is.
    const tabs = tableTabs ? layoutChatTabs(markup, fontSizeScale, measureChatTabCells(format)) : null;
    const { runs, links } = parseFlashTextMarkupWithLinks(tabs?.markup ?? markup, format);
    const options = { wordWrap: true, wrapWidth: Math.max(1, Math.floor(wrapWidth)), breakWords: true, tabStops: tabs?.tabStops };
    const exact = renderFlashTextCanvas(runs, format, options);
    const rendered = exact ?? renderBrowserTextCanvas(runs, options);

    if (!rendered) return undefined;

    // The laid-out lines themselves: `textHeight` is their exact heights, which `lineHeight` (whole px) does not divide.
    return { ...rendered, textWidth: Math.ceil(rendered.textWidth), lineCount: Math.max(1, rendered.lineLayout.length), exact: !!exact, links };
};
