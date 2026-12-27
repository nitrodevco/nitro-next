/**
 * Hit testing a rendered text block (characters and links) on the layout it was drawn from.
 * Coordinates are in the bitmap's space, gutter included.
 */
import { FlashTextCanvas } from './flashTextCanvas';
import { FlashTextRenderer } from './FlashTextRenderer';

/**
 * The index of the character whose box (line height by advance width) holds the point, or -1 when
 * none does (the gutter, past a line's end, below the last line).
 */
export const flashTextCharIndexAtPoint = ({ lineLayout, lineOffsets, lineHeight, lineTops, textHeight, gutter }: FlashTextCanvas, x: number, y: number): number => {
    if (y < gutter || lineHeight <= 0 || (lineTops && ((y - gutter) >= textHeight))) return -1;

    // Lines of their own heights: the last one starting at or above the point.
    const lineIndex = lineTops ? lineTops.findLastIndex(top => top <= (y - gutter)) : Math.floor((y - gutter) / lineHeight);
    const line = lineLayout[lineIndex];

    if (!line) return -1;

    const lineX = x - gutter - lineOffsets[lineIndex];
    let index = line.start;

    for (const segment of line.segments) {
        if (lineX >= segment.x && lineX < segment.x + segment.width) {
            const positions = FlashTextRenderer.measureCharPositions(segment.text, segment.format);

            if (!positions) return -1;

            const segmentX = lineX - segment.x;

            for (let column = 0; column < segment.text.length; column++) {
                if (segmentX >= positions[column] && segmentX < positions[column + 1]) return index + column;
            }

            return -1;
        }

        index += segment.text.length;
    }

    return -1;
};

/** `TextEvent.text`: an `event:` link's text after the prefix; any other href as it is. */
export const flashLinkText = (href: string) => (href.startsWith('event:') ? href.substring(6) : href);

/** The `href` of the `<a>` whose glyphs hold the point, or `undefined`. */
export const flashTextLinkAtPoint = (rendered: FlashTextCanvas, x: number, y: number): string | undefined => {
    if (!rendered.links?.length) return undefined;

    const index = flashTextCharIndexAtPoint(rendered, x, y);

    if (index < 0) return undefined;

    return rendered.links.find(link => (index >= link.start) && (index < link.end))?.href;
};
