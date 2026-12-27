/**
 * Caret and selection geometry of a text field, read off the same layout the block renderer
 * draws - so the caret sits exactly between the glyphs it is drawn next to, on the line they are
 * on. Coordinates are in the rendered bitmap's own space, gutter included.
 *
 * The field's lines are laid out once (`flashTextFieldLines`); the caret, the selection, the place a
 * press lands on and the line keys all read those.
 */
import { FLASH_TEXT_GUTTER, FlashTextLayoutOptions, flashTextLineHeight, flashTextLineTops, layoutFlashTextBlock } from './flashTextBlock';
import { FlashTextFormat } from './flashTextFormat';
import { FlashTextRenderer } from './FlashTextRenderer';

export interface TextFieldRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** A line of a text field as it is drawn. */
export interface TextFieldLine {
    /** The line holds `[start, end)` of the text; the space or line break it ended at is in no line. */
    start: number;
    end: number;
    y: number;
    /** Down to the next line. */
    height: number;
    /** The x of the gap before the line's character `column`; the last one, `end - start`, follows its last character. */
    gapAt: (column: number) => number;
}

/** The lines `text` is drawn in; `null` when it cannot be laid out exactly. */
export const flashTextFieldLines = (text: string, format: FlashTextFormat, options: FlashTextLayoutOptions = {}): TextFieldLine[] | null => {
    const lines = layoutFlashTextBlock(text, format, options);
    const lineHeight = flashTextLineHeight(format);
    const tops = lines && flashTextLineTops(lines.length, format);

    if (!lines?.length || !tops || (lineHeight === null)) return null;

    return lines.map((line, index) => {
        let positions: number[] | null | undefined;

        return {
            start: line.start,
            end: line.end,
            y: FLASH_TEXT_GUTTER + tops[index],
            height: (index < (lines.length - 1)) ? (tops[index + 1] - tops[index]) : lineHeight,
            gapAt: (column) => {
                if (column <= 0) return FLASH_TEXT_GUTTER;

                if (positions === undefined) positions = FlashTextRenderer.measureCharPositions(line.text, format);

                return FLASH_TEXT_GUTTER + (positions?.[column] ?? line.width);
            },
        };
    });
};

/** Whether the line ends inside a word too long for the field: the gap at its end is also the next line's first. */
const isBrokenWord = (lines: readonly TextFieldLine[], lineIndex: number): boolean => (lines[lineIndex + 1]?.start === lines[lineIndex].end);

/** The line the caret stands on before character `index`: the later one where a broken word gives it two. */
export const textFieldLineAt = (lines: readonly TextFieldLine[], index: number): number => {
    const lineIndex = lines.findIndex(line => index <= line.end);

    if (lineIndex < 0) return lines.length - 1;

    return ((index === lines[lineIndex].end) && isBrokenWord(lines, lineIndex)) ? (lineIndex + 1) : lineIndex;
};

const gapBefore = ({ start, end, gapAt }: TextFieldLine, index: number): number => gapAt(Math.max(start, Math.min(index, end)) - start);

/** Where the caret stands before character `index`. */
export const textFieldCaretRect = (lines: readonly TextFieldLine[], index: number): TextFieldRect => {
    const line = lines[textFieldLineAt(lines, index)];

    return { x: gapBefore(line, index), y: line.y, width: 1, height: line.height };
};

/** One rectangle per line the range `[start, end)` touches. */
export const textFieldSelectionRects = (lines: readonly TextFieldLine[], start: number, end: number): TextFieldRect[] => {
    if (start === end) return [];

    return lines.filter(line => (end > line.start) && (start <= line.end)).map((line) => {
        const from = gapBefore(line, start);

        return { x: from, y: line.y, width: Math.max(1, gapBefore(line, end) - from), height: line.height };
    });
};

/**
 * The index whose caret is drawn nearest `x` on a line. Where the line ends inside a word that is the gap
 * before its last character at most: the one after it is drawn on the next line.
 */
const indexOnLine = (lines: readonly TextFieldLine[], lineIndex: number, x: number): number => {
    const { start, end, gapAt } = lines[lineIndex];
    const last = (end - start) - (isBrokenWord(lines, lineIndex) ? 1 : 0);
    let low = 0;
    let high = last;

    // The first gap at or past `x`, or the last one.
    while (low < high) {
        const middle = (low + high) >> 1;

        if (gapAt(middle) >= x) high = middle;
        else low = middle + 1;
    }

    return start + (((low > 0) && ((x - gapAt(low - 1)) <= Math.abs(gapAt(low) - x))) ? (low - 1) : low);
};

/** The index whose caret is nearest a point: on the line under it, the first above the text and the last below it. */
export const textFieldIndexAt = (lines: readonly TextFieldLine[], x: number, y: number): number => {
    const lineIndex = lines.findIndex(line => y < (line.y + line.height));

    return indexOnLine(lines, (lineIndex < 0) ? (lines.length - 1) : lineIndex, x);
};

/**
 * Where Up (`-1`) and Down (`1`) take the caret: to the gap nearest its x on the next line that way, and from
 * the first or the last line to that line's own start or end.
 */
export const textFieldIndexOnNextLine = (lines: readonly TextFieldLine[], index: number, step: -1 | 1): number => {
    const lineIndex = textFieldLineAt(lines, index);

    if (!lines[lineIndex + step]) return (step < 0) ? lines[lineIndex].start : lines[lineIndex].end;

    return indexOnLine(lines, lineIndex + step, gapBefore(lines[lineIndex], index));
};

/**
 * `TextField`'s scroll along one axis once the caret, `from` to `to`, has moved: as it was while the caret is
 * in view, else moved by as little as shows it, and never past the text's `end`.
 */
export const textFieldScroll = (offset: number, from: number, to: number, view: number, end: number): number => {
    if (view <= 0) return 0;

    const kept = Math.min(offset, end - view);

    return Math.max(0, Math.min(from, Math.max(kept, to - view)));
};
