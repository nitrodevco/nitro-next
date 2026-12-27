/**
 * Text fitting for `TableView` cells (`overflow_replace` in `TextController`). Flash shortens only
 * `"left"` and `"right"` columns; a centred column, the default, keeps its whole text and is cut off
 * by the cell. Widths come from the Flash text layout when the captured fonts cover the string, else
 * from canvas metrics, as in `ThemeText`.
 */
import { CanvasTextMetrics } from 'pixi.js';

import { FlashTextRenderer, getPixiTextStyle, HABBO_TEXT_STYLES, normalizeFlashTextFormat, TextStyleKey } from '#base/theme';

export const TABLE_OVERFLOW_REPLACE = '...';

/** The left edge of every character, followed by the text's width, gutter excluded. */
const charPositions = (text: string, textStyle: TextStyleKey): number[] => {
    const flash = FlashTextRenderer.measureCharPositions(text, normalizeFlashTextFormat(HABBO_TEXT_STYLES[textStyle]));

    if (flash) return flash;

    const style = getPixiTextStyle(textStyle);
    const positions: number[] = [ 0 ];

    for (let index = 1; index <= text.length; index++) positions.push(CanvasTextMetrics.measureText(text.slice(0, index), style).width);

    return positions;
};

/** The width of a single line, as `TextField.textWidth`. */
export const measureTableText = (text: string, textStyle: TextStyleKey): number => {
    if (!text.length) return 0;

    const positions = charPositions(text, textStyle);

    return positions[positions.length - 1];
};

export interface FittedTableText {
    text: string;
    /** The text was shortened, so the cell shows the full text in its tooltip. */
    overflown: boolean;
}

/**
 * Drops characters and appends the replacement until the text fits. `availableWidth` is the window's
 * width less its margins.
 */
export const fitTableText = (text: string, textStyle: TextStyleKey, availableWidth: number): FittedTableText => {
    if (!text.length || availableWidth <= 0) return { text, overflown: false };

    const positions = charPositions(text, textStyle);

    if (positions[positions.length - 1] <= availableWidth) return { text, overflown: false };

    const replaceWidth = measureTableText(TABLE_OVERFLOW_REPLACE, textStyle);
    let length = text.length;

    while (length > 0 && (positions[length] + replaceWidth) > availableWidth) length--;

    return { text: text.slice(0, length) + TABLE_OVERFLOW_REPLACE, overflown: true };
};
