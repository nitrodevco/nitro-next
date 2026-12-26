import { Texture } from 'pixi.js';

import { flashTextLinkAtPoint } from '../font/flash-text';
import { renderChatBubbleCanvas } from './ChatBubbleCanvas';

/** A chat bubble's text as a texture: `renderChatBubbleCanvas`'s canvas, for a bubble Pixi draws. */
export interface ChatBubbleTextRender {
    texture: Texture;
    /** The laid-out text's extent (the Flash `TextField.textWidth` / `textHeight`). */
    textWidth: number;
    textHeight: number;
    /** `TextField.numLines`. */
    lineCount: number;
    /** Drawn by the Flash text renderer - `false` when it fell back to the browser's text. */
    exact: boolean;
    /** The `href` of the link (`<a href>`) whose glyphs hold a point of the text, if any. */
    linkAt: (x: number, y: number) => string | undefined;
}

export const renderChatBubbleText = (markup: string, fontFace: string, fontSize: number, color: number, wrapWidth: number, tableTabs: boolean = false, fontSizeScale: number = 1): ChatBubbleTextRender | undefined => {
    const rendered = renderChatBubbleCanvas(markup, fontFace, fontSize, color, wrapWidth, tableTabs, fontSizeScale);

    if (!rendered) return undefined;

    // Owned by the bubble and destroyed with it - kept out of Pixi's global `Cache`.
    const texture = Texture.from(rendered.canvas, true);
    const { textWidth, textHeight, lineCount, exact } = rendered;

    return { texture, textWidth, textHeight, lineCount, exact, linkAt: (x, y) => flashTextLinkAtPoint(rendered, x, y) };
};
