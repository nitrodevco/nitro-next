/**
 * A multi-line text block on top of `FlashTextRenderer`: greedy word wrap on the exact advance
 * widths, one rendered run per same-format stretch of a line, stacked at the font's own line
 * height into one premultiplied RGBA bitmap - with the 2px gutter a Flash `TextField` has on
 * every side.
 */
import { roundTiesEven } from './air32/mathColor';
import { NativeRenderResult } from './air32/types';
import { FlashTextFormat, normalizeFlashTextFormat } from './flashTextFormat';
import { FlashTextMetrics, FlashTextRenderer } from './FlashTextRenderer';

/** The index of the next line break (`\n` or `\r`) from `from`, or -1. */
const nextLineBreak = (text: string, from: number): number => {
    const lineFeed = text.indexOf('\n', from);
    const carriageReturn = text.indexOf('\r', from);

    if (lineFeed < 0) return carriageReturn;
    if (carriageReturn < 0) return lineFeed;

    return Math.min(lineFeed, carriageReturn);
};

/** A stretch of text in one format; a block of rich text is several of them. */
export interface FlashTextRun {
    text: string;
    format: FlashTextFormat;
}

/** A same-format stretch of one laid-out line, `x` px from the line's own left edge. */
export interface FlashTextSegment extends FlashTextRun {
    x: number;
    width: number;
}

export interface FlashTextLine {
    text: string;
    segments: FlashTextSegment[];
    width: number;
    /** The line covers `[start, end)` of the block's text; the space or newline it broke at is consumed. */
    start: number;
    end: number;
}

export interface FlashTextLayoutOptions {
    wordWrap?: boolean;
    wrapWidth?: number;
    /** Breaks a word wider than `wrapWidth` between characters instead of letting it overflow. */
    breakWords?: boolean;
    /**
     * `TextFormat.tabStops`: a tab advances to the first of these x positions (px from the line's
     * left edge) past the text before it. A tab with no stop left takes no width.
     */
    tabStops?: readonly number[];
}

/** A tab character: laid out as a gap up to the next tab stop, never drawn. */
export const FLASH_TEXT_TAB = '\t';

export interface FlashTextBlockOptions extends FlashTextLayoutOptions {
    align?: 'left' | 'center' | 'right';
    /** A fixed bitmap width; the text's own width plus gutters when absent. */
    width?: number;
    /** The advance from one line to the next in px; the font's own line height when absent. */
    lineHeight?: number;
}

export interface FlashTextBlock {
    width: number;
    height: number;
    /** Premultiplied RGBA. */
    pixels: Uint8ClampedArray;
    lines: string[];
    lineHeight: number;
    baseline: number;
    textWidth: number;
    /**
     * `TextField.textHeight`: the lines at their exact heights with the leading between them, no gutters
     * (`flashTextHeight`) - a fraction of a pixel off `lineHeight` times the lines, which whole-pixel lines make.
     */
    textHeight: number;
    gutter: number;
    /** The laid-out lines, and how far each one is shifted right inside the gutters by `align` - what a hit test reads. */
    lineLayout: FlashTextLine[];
    lineOffsets: number[];
    /**
     * Where each line starts below the top gutter, when the lines are not all `lineHeight` apart: a line
     * whose runs have other metrics than the first run's (`<font size>`, a style sheet's `<h1>`) is as tall
     * as its own runs make it. Absent when every line is `lineHeight` tall.
     */
    lineTops?: number[];
    /**
     * `TextField.height` with `autoSize` on: the lines' exact heights and the gutters, a fraction of a pixel
     * more than `height` or less. `TextController` floors it into the window - see `flashTextFieldHeight`.
     */
    fieldHeight: number;
}

/** The width of `text` in `format`, or `null` when it cannot be measured. */
export type FlashTextMeasure = (text: string, format: FlashTextFormat) => number | null;

/** The empty border a Flash `TextField` keeps around its text. */
export const FLASH_TEXT_GUTTER = 2;

/**
 * Breaks `runs` into lines. Generic over `measure` so the exact renderer and a canvas fallback
 * wrap the same way; returns `null` as soon as a stretch cannot be measured.
 */
export const layoutFlashTextLines = (runs: readonly FlashTextRun[], options: FlashTextLayoutOptions, measure: FlashTextMeasure): FlashTextLine[] | null => {
    const text = runs.map(run => run.text).join('');
    const runIndexes: number[] = [];

    runs.forEach((run, runIndex) => {
        for (let index = 0; index < run.text.length; index++) runIndexes.push(runIndex);
    });

    const widths = new Map<string, number | null>();
    const measureCached = (piece: string, runIndex: number): number | null => {
        const key = `${runIndex}|${piece}`;

        if (!widths.has(key)) widths.set(key, measure(piece, runs[runIndex].format));

        return widths.get(key) ?? null;
    };

    /** The same-format stretches of `[start, end)`, positioned left to right; `null` when one is unmeasurable. */
    const segmentsOf = (start: number, end: number): FlashTextSegment[] | null => {
        const segments: FlashTextSegment[] = [];
        let x = 0;

        for (let from = start; from < end;) {
            if (text[from] === FLASH_TEXT_TAB) {
                const stop = options.tabStops?.find(position => (position > x));
                const width = (stop === undefined) ? 0 : (stop - x);

                segments.push({ text: FLASH_TEXT_TAB, format: runs[runIndexes[from]].format, x, width });
                x += width;
                from++;

                continue;
            }

            let to = from + 1;

            while (to < end && runIndexes[to] === runIndexes[from] && text[to] !== FLASH_TEXT_TAB) to++;

            const piece = text.slice(from, to);
            const width = measureCached(piece, runIndexes[from]);

            if (width == null) return null;

            segments.push({ text: piece, format: runs[runIndexes[from]].format, x, width });
            x += width;
            from = to;
        }

        return segments;
    };

    const widthOf = (start: number, end: number): number | null => {
        const segments = segmentsOf(start, end);

        return segments ? segments.reduce((total, segment) => total + segment.width, 0) : null;
    };

    const lines: FlashTextLine[] = [];
    const wrapWidth = (options.wordWrap && options.wrapWidth != null && options.wrapWidth > 0) ? options.wrapWidth : null;
    let failed = false;

    const pushLine = (start: number, end: number): void => {
        const segments = segmentsOf(start, end);

        if (!segments) {
            failed = true;

            return;
        }

        lines.push({ text: text.slice(start, end), segments, width: segments.reduce((total, segment) => total + segment.width, 0), start, end });
    };

    /** How many characters of the word at `[start, end)` fit into `wrapWidth` - at least one. */
    const fittingLength = (start: number, end: number, limit: number): number => {
        let length = 1;

        while (start + length < end) {
            const width = widthOf(start, start + length + 1);

            if (width == null || width > limit) break;

            length++;
        }

        return length;
    };

    let paragraphStart = 0;

    while (paragraphStart <= text.length && !failed) {
        // A `TextField` breaks the line at a carriage return as at a line feed; `\r\n` is one break.
        const newline = nextLineBreak(text, paragraphStart);
        const paragraphEnd = (newline < 0) ? text.length : newline;

        if (wrapWidth == null) {
            pushLine(paragraphStart, paragraphEnd);
        } else {
            let lineStart = paragraphStart;
            let lineEnd = paragraphStart;
            let wordStart = paragraphStart;

            while (wordStart <= paragraphEnd && !failed) {
                const space = text.indexOf(' ', wordStart);
                const wordEnd = (space < 0 || space > paragraphEnd) ? paragraphEnd : space;

                if (lineEnd === lineStart) {
                    // An empty line takes the word whatever its width, like the client's own wrap.
                    lineStart = wordStart;
                    lineEnd = wordEnd;
                } else {
                    const width = widthOf(lineStart, wordEnd);

                    if (width == null) {
                        failed = true;
                    } else if (width <= wrapWidth) {
                        lineEnd = wordEnd;
                    } else {
                        pushLine(lineStart, lineEnd);
                        lineStart = wordStart;
                        lineEnd = wordEnd;
                    }
                }

                if (options.breakWords) {
                    let width = widthOf(lineStart, lineEnd);

                    while (!failed && width != null && width > wrapWidth && lineEnd - lineStart > 1 && !text.slice(lineStart, lineEnd).includes(' ')) {
                        const length = fittingLength(lineStart, lineEnd, wrapWidth);

                        pushLine(lineStart, lineStart + length);
                        lineStart += length;
                        width = widthOf(lineStart, lineEnd);
                    }
                }

                wordStart = wordEnd + 1;
            }

            if (!failed) pushLine(lineStart, lineEnd);
        }

        if (newline < 0) break;

        paragraphStart = newline + (((text[newline] === '\r') && (text[newline + 1] === '\n')) ? 2 : 1);
    }

    return failed ? null : lines;
};

const measureExact: FlashTextMeasure = (text, format) => FlashTextRenderer.measure(text, format);

const toRuns = (content: string | readonly FlashTextRun[], format: FlashTextFormat): readonly FlashTextRun[] => ((typeof content === 'string') ? [ { text: content, format } ] : content);

/** The exact layout of a block - what the caret and selection geometry of a text field read. */
export const layoutFlashTextBlock = (content: string | readonly FlashTextRun[], format: Partial<FlashTextFormat> | null | undefined, options: FlashTextBlockOptions = {}): FlashTextLine[] | null => {
    return layoutFlashTextLines(toRuns(content, normalizeFlashTextFormat(format)), { ...options, wrapWidth: options.wrapWidth ?? options.width }, measureExact);
};

/** The advance from one line of `format` to the next, in whole px. */
export const flashTextLineHeight = (format: FlashTextFormat): number | null => {
    const metrics = FlashTextRenderer.metrics(format);

    return metrics ? Math.round(metrics.ascent + metrics.descent + format.leading) : null;
};

const blitPremultiplied = (source: Uint8ClampedArray, sourceWidth: number, sourceHeight: number, destination: Uint8ClampedArray, destinationWidth: number, destinationHeight: number, offsetX: number, offsetY: number): void => {
    for (let sourceY = 0; sourceY < sourceHeight; sourceY++) {
        const destinationY = sourceY + offsetY;

        if (destinationY < 0 || destinationY >= destinationHeight) continue;

        for (let sourceX = 0; sourceX < sourceWidth; sourceX++) {
            const destinationX = sourceX + offsetX;

            if (destinationX < 0 || destinationX >= destinationWidth) continue;

            const sourceOffset = (sourceY * sourceWidth + sourceX) * 4;
            const sourceAlpha = source[sourceOffset + 3];

            if (sourceAlpha === 0) continue;

            const destinationOffset = (destinationY * destinationWidth + destinationX) * 4;
            const inverseAlpha = 1 - sourceAlpha / 255;

            destination[destinationOffset] = source[sourceOffset] + destination[destinationOffset] * inverseAlpha;
            destination[destinationOffset + 1] = source[sourceOffset + 1] + destination[destinationOffset + 1] * inverseAlpha;
            destination[destinationOffset + 2] = source[sourceOffset + 2] + destination[destinationOffset + 2] * inverseAlpha;
            destination[destinationOffset + 3] = sourceAlpha + destination[destinationOffset + 3] * inverseAlpha;
        }
    }
};

type RenderedLine = { segment: FlashTextSegment; rendered: NativeRenderResult }[];

/** A line's metrics: its tallest runs' ascent and descent, and its baseline below its top. */
const lineMetricsOf = (line: FlashTextLine, block: FlashTextMetrics): { ascent: number; descent: number; baseline: number } => {
    const segments = line.segments.filter(segment => segment.text.length && (segment.text !== FLASH_TEXT_TAB));
    const all = segments.map(segment => FlashTextRenderer.metrics(segment.format) ?? block);

    if (!all.length) return block;

    return { ascent: Math.max(...all.map(x => x.ascent)), descent: Math.max(...all.map(x => x.descent)), baseline: Math.max(...all.map(x => x.baseline)) };
};

/**
 * `TextField`'s lines, each as tall as its own runs (ascent + descent + leading), when one has other
 * metrics than the block's first run: where each starts. `undefined` when every line has the first run's
 * metrics, which lays the lines `lineHeight` apart as before.
 */
const mixedLineTops = (lines: FlashTextLine[], block: FlashTextMetrics, leading: number): number[] | undefined => {
    const all = lines.map(line => lineMetricsOf(line, block));
    const advance = (x: { ascent: number; descent: number }) => Math.round(x.ascent + x.descent + leading);
    const blockAdvance = advance(block);

    // Compared as drawn - whole-pixel advances and baselines - so a bold run's fraction of a pixel less descent changes nothing.
    if (all.every(x => (advance(x) === blockAdvance) && (Math.round(x.baseline) === Math.round(block.baseline)))) return undefined;

    const tops: number[] = [];
    let top = 0;

    for (const x of all) {
        tops.push(top);
        top += advance(x);
    }

    return tops;
};

const toTwips = (value: number): number => Math.round(value * 20);

/**
 * Where each line of one height starts below the first, drawn. `TextField` stacks its lines by their
 * exact heights, in twips, and puts every baseline on a whole pixel as it does the first line's
 * (`FlashTextRenderer.metrics`): Ubuntu 12's 13.4 px lines are 14, 13, 13, 14 and 13 px apart, not 13 each.
 * Advanced anti-aliasing only - the rounding read from the official client; normal keeps whole-pixel advances.
 */
const uniformLineTops = (count: number, metrics: FlashTextMetrics, leading: number, format: FlashTextFormat, lineHeight: number): number[] => {
    if (format.antiAliasType !== 'advanced') return Array.from({ length: count }, (_, index) => index * lineHeight);

    const firstTwips = toTwips(FLASH_TEXT_GUTTER + metrics.ascent);
    const advanceTwips = toTwips(metrics.ascent + metrics.descent + leading);
    const first = roundTiesEven(firstTwips / 20);

    return Array.from({ length: count }, (_, index) => roundTiesEven((firstTwips + (index * advanceTwips)) / 20) - first);
};

/** Where each of `count` lines of plain text in `format` starts below the top gutter - where `renderTextBlock` draws it. */
export const flashTextLineTops = (count: number, format: FlashTextFormat): number[] | null => {
    const metrics = FlashTextRenderer.metrics(format);
    const lineHeight = flashTextLineHeight(format);

    return (metrics && (lineHeight !== null)) ? uniformLineTops(count, metrics, format.leading, format, lineHeight) : null;
};

/**
 * `TextField.textHeight`: the lines' exact heights in twips - ascent and descent, with the leading
 * between them - and no gutters. Ubuntu 11's lines are 12.3 px, so seven are 86.1 px where seven
 * whole-pixel lines (12 each) were 84; Ubuntu 13's are 14.55, so seven are 101.85 where 15 each made 105.
 */
export const flashTextHeight = (lines: readonly { ascent: number; descent: number }[], leading: number): number => {
    const twips = lines.reduce((total, line) => total + toTwips(line.ascent + line.descent), 0) + (Math.max(0, lines.length - 1) * toTwips(leading));

    return twips / 20;
};

/**
 * `TextField.height` under `autoSize`: `textHeight` (`flashTextHeight`) and the gutter above and below.
 * `TextController` floors it into the window, so one 13.4 px Ubuntu 12 line makes a 17 px window and
 * two make 30, the heights the layouts were saved with; the bitmap, sized for whole-pixel lines, is 18 and 31 tall.
 */
const flashTextFieldHeight = (lines: readonly { ascent: number; descent: number }[], leading: number): number => flashTextHeight(lines, leading) + (FLASH_TEXT_GUTTER * 2);

/** `renderTextBlock` for lines of different heights (`mixedLineTops`): every run of a line on the line's baseline. */
const renderMixedLines = (lines: FlashTextLine[], renderedLines: RenderedLine[], lineTops: number[], { width, metrics, leading, align, lineHeight, textWidth, gutter }: { width: number; metrics: FlashTextMetrics; leading: number; align: 'left' | 'center' | 'right'; lineHeight: number; textWidth: number; gutter: number }): FlashTextBlock => {
    const all = lines.map(line => lineMetricsOf(line, metrics));
    const last = all.length - 1;
    const height = Math.max(1, lineTops[last] + Math.ceil(all[last].ascent + all[last].descent) + gutter * 2);
    const pixels = new Uint8ClampedArray(width * height * 4);
    const innerWidth = width - gutter * 2;
    const lineOffsets = lines.map(line => ((align === 'center') ? Math.floor((innerWidth - line.width) / 2) : (align === 'right') ? Math.floor(innerWidth - line.width) : 0));

    renderedLines.forEach((renderedSegments, lineIndex) => {
        const lineX = lineOffsets[lineIndex];

        for (const { segment, rendered } of renderedSegments) {
            const own = FlashTextRenderer.metrics(segment.format) ?? metrics;
            const y = lineTops[lineIndex] + Math.round(all[lineIndex].baseline - own.baseline);

            if (rendered.retainedPixels) blitPremultiplied(rendered.retainedPixels, rendered.width, rendered.height, pixels, width, height, lineX + Math.round(segment.x), y);
        }
    });

    return { width, height, pixels, lines: lines.map(line => line.text), lineHeight, baseline: metrics.baseline + gutter, textWidth, textHeight: flashTextHeight(all, leading), gutter, lineLayout: lines, lineOffsets, lineTops, fieldHeight: flashTextFieldHeight(all, leading) };
};

/**
 * Renders plain text, or rich text as runs, into one bitmap. The first run's format (or
 * `format` for plain text) decides the block's line height and baseline; a line whose runs have other
 * metrics is as tall as they make it (`mixedLineTops`). Returns `null` when
 * the exact renderer cannot take the text - an uncaptured glyph, a fractional size, letter
 * spacing - and the caller falls back to the browser's own text.
 */
export const renderTextBlock = (content: string | readonly FlashTextRun[], format: Partial<FlashTextFormat> | null | undefined, options: FlashTextBlockOptions = {}): FlashTextBlock | null => {
    const blockFormat = normalizeFlashTextFormat(format);
    const runs = toRuns(content, blockFormat);
    const lines = layoutFlashTextLines(runs, { ...options, wrapWidth: options.wrapWidth ?? options.width }, measureExact);

    if (!lines) return null;

    const metrics = FlashTextRenderer.metrics(runs[0]?.format ?? blockFormat);

    if (!metrics) return null;

    const align = options.align ?? 'left';
    const gutter = FLASH_TEXT_GUTTER;
    const lineHeight = options.lineHeight ?? Math.round(metrics.ascent + metrics.descent + (runs[0]?.format ?? blockFormat).leading);
    const textWidth = Math.max(0, ...lines.map(line => line.width));
    const renderedLines: RenderedLine[] = [];
    let inkWidth = 0;

    for (const line of lines) {
        const renderedSegments: { segment: FlashTextSegment; rendered: NativeRenderResult }[] = [];

        for (const segment of line.segments) {
            if (!segment.text.length || (segment.text === FLASH_TEXT_TAB)) continue;

            const rendered = FlashTextRenderer.render(segment.text, segment.format);

            if (!rendered?.retainedPixels) return null;

            renderedSegments.push({ segment, rendered });
            // An italic run leans past its advance width; the bitmap has to hold that overhang too.
            inkWidth = Math.max(inkWidth, Math.round(segment.x) + rendered.width);
        }

        renderedLines.push(renderedSegments);
    }

    const width = Math.max(1, Math.ceil(options.width ?? Math.max(textWidth + gutter * 2, inkWidth)));
    const leading = (runs[0]?.format ?? blockFormat).leading;
    const lineTops = (options.lineHeight === undefined) ? mixedLineTops(lines, metrics, leading) : undefined;

    if (lineTops) return renderMixedLines(lines, renderedLines, lineTops, { width, metrics, leading, align, lineHeight, textWidth, gutter });

    const tops = (options.lineHeight === undefined)
        ? uniformLineTops(lines.length, metrics, leading, runs[0]?.format ?? blockFormat, lineHeight)
        : lines.map((_, index) => index * lineHeight);
    const lastTop = tops[tops.length - 1] ?? 0;
    // As tall as whole-pixel lines made it, or more when the exact ones run past that and the last line's ink would be cut.
    const height = Math.max(1, (lines.length - 1) * lineHeight + Math.ceil(metrics.ascent + metrics.descent) + gutter * 2, lastTop + Math.ceil(metrics.ascent + metrics.descent) + gutter);
    // A caller's own `lineHeight` has no `TextField` behind it: its lines are that tall, whole.
    const textHeight = (options.lineHeight === undefined) ? flashTextHeight(lines.map(() => metrics), leading) : (lines.length * lineHeight);
    const fieldHeight = (options.lineHeight === undefined) ? (textHeight + gutter * 2) : ((lines.length - 1) * lineHeight + metrics.ascent + metrics.descent + gutter * 2);
    const pixels = new Uint8ClampedArray(width * height * 4);
    const innerWidth = width - gutter * 2;
    const lineOffsets = lines.map(line => ((align === 'center') ? Math.floor((innerWidth - line.width) / 2) : (align === 'right') ? Math.floor(innerWidth - line.width) : 0));

    renderedLines.forEach((renderedSegments, lineIndex) => {
        const lineX = lineOffsets[lineIndex];

        for (const { segment, rendered } of renderedSegments) {
            if (rendered.retainedPixels) blitPremultiplied(rendered.retainedPixels, rendered.width, rendered.height, pixels, width, height, lineX + Math.round(segment.x), tops[lineIndex]);
        }
    });

    const spread = tops.some((top, index) => top !== index * lineHeight);

    return { width, height, pixels, lines: lines.map(line => line.text), lineHeight, baseline: metrics.baseline + gutter, textWidth, textHeight, gutter, lineLayout: lines, lineOffsets, fieldHeight, ...(spread ? { lineTops: tops } : {}) };
};
