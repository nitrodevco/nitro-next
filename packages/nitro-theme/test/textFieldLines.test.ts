/**
 * A text field's caret goes by the lines the field is drawn in. Ubuntu 12's lines are 13.4 px, drawn 13 or
 * 14 apart; a caret on lines of 13 each was a line off some thirty lines down, so a press deep in a forum
 * post landed on another line than the one pressed. Up, Down, Home and End were left to a hidden native
 * field one pixel wide, where a line is a character and Up moves one to the left. And a scroll worked out
 * from the caret alone moved the text away from under the press.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { FLASH_TEXT_GUTTER, renderTextBlock } from '../src/font/flash-text/flashTextBlock';
import { flashTextFieldLines, textFieldCaretRect, textFieldIndexAt, textFieldIndexOnNextLine, TextFieldLine, textFieldLineAt, textFieldScroll, textFieldSelectionRects } from '../src/font/flash-text/flashTextCaret';
import { normalizeFlashTextFormat } from '../src/font/flash-text/flashTextFormat';
import { registerNativeFontBundle } from '../src/font/flash-text/FlashTextRenderer';
import { HABBO_TEXT_STYLES } from '../src/font/flash-text/habboTextStyles';

registerNativeFontBundle('Ubuntu', '400', 'normal', JSON.parse(readFileSync(new URL('../../nitro-react/public/assets/fonts/ubuntu-regular.air51.json', import.meta.url), 'utf8')));

/** The forum post's field: Ubuntu 12, 440 px of text across. */
const FORMAT = normalizeFlashTextFormat({ ...HABBO_TEXT_STYLES.u_regular, fontSize: 12 });
const WRAP = { wordWrap: true, wrapWidth: 440, breakWords: true };

const linesOf = (text: string): TextFieldLine[] => {
    const lines = flashTextFieldLines(text, FORMAT, WRAP);

    assert.ok(lines, 'the text is laid out exactly');

    return lines;
};

const POST = Array.from({ length: 14 }, (_, index) => `P${index + 1} the quick brown fox jumps over the lazy dog while seven wizards mix a very large potion for the king and all of his guests tonight.`).join('\n');

void test('every line of a long text has its caret where the line is drawn', () => {
    const lines = linesOf(POST);
    const block = renderTextBlock(POST, FORMAT, WRAP);

    assert.equal(lines.length, 28);
    assert.deepEqual(lines.map(line => line.y - FLASH_TEXT_GUTTER), block?.lineTops);
    // Each line reaches down to the next, so no press falls between two.
    assert.ok(lines.every((line, index) => (index === (lines.length - 1)) || ((line.y + line.height) === lines[index + 1].y)));
});

void test('a press takes the caret to the gap it is nearest, wherever in the text it is', () => {
    const lines = linesOf(POST);

    for (let index = 0; index <= POST.length; index++) {
        const caret = textFieldCaretRect(lines, index);

        for (const y of [ caret.y, caret.y + caret.height - 1 ]) assert.equal(textFieldIndexAt(lines, caret.x, y), index);
    }

    assert.equal(textFieldIndexAt(lines, -50, -50), 0);
    assert.equal(textFieldIndexAt(lines, 9999, 9999), POST.length);
});

void test('Up and Down keep the caret over the same place on the next line', () => {
    const lines = linesOf(POST);
    const index = POST.indexOf('jumps', POST.indexOf('P10'));
    const from = textFieldCaretRect(lines, index);

    for (const step of [ -1, 1 ] as const) {
        const to = textFieldIndexOnNextLine(lines, index, step);

        assert.equal(textFieldLineAt(lines, to), textFieldLineAt(lines, index) + step);
        assert.ok(Math.abs(textFieldCaretRect(lines, to).x - from.x) <= 6, 'within a character of where it was');
    }
});

void test('Up on the first line goes to its start and Down on the last to its end; blank lines are lines', () => {
    const text = 'first line\n\nlast line';
    const lines = linesOf(text);

    assert.equal(textFieldIndexOnNextLine(lines, 4, -1), 0);
    assert.equal(textFieldIndexOnNextLine(lines, 4, 1), 11);
    assert.equal(textFieldIndexOnNextLine(lines, 11, 1), 12);
    assert.equal(textFieldIndexOnNextLine(lines, 14, 1), text.length);

    const [ empty ] = linesOf('');

    assert.deepEqual([ empty.start, empty.end, textFieldIndexAt([ empty ], 100, 100) ], [ 0, 0, 0 ]);
});

void test('a word broken over lines never takes the caret to another line than the one meant', () => {
    const text = 'W'.repeat(95);
    const lines = linesOf(text);

    assert.equal(lines.length, 3);
    assert.equal(lines[1].start, lines[0].end);

    // Before the second line's first character is on the second line, not after the first line's last.
    assert.equal(textFieldLineAt(lines, lines[1].start), 1);
    assert.equal(textFieldIndexAt(lines, 0, lines[1].y), lines[1].start);
    // Past the first line's end stays on the first line.
    assert.equal(textFieldLineAt(lines, textFieldIndexAt(lines, 9999, lines[0].y)), 0);

    // From the far right of the second line, Up gets to the first.
    const right = textFieldIndexAt(lines, 9999, lines[1].y);

    assert.equal(textFieldLineAt(lines, textFieldIndexOnNextLine(lines, right, -1)), 0);
});

void test('a selection is one box a line, from its first gap to its last', () => {
    const text = 'first line\nsecond line\nthird line';
    const lines = linesOf(text);
    const rects = textFieldSelectionRects(lines, 6, 27);

    assert.deepEqual(rects.map(rect => rect.y), lines.map(line => line.y));
    assert.equal(rects[0].x, textFieldCaretRect(lines, 6).x);
    assert.equal(rects[1].x, FLASH_TEXT_GUTTER);
    assert.equal(rects[2].x + rects[2].width, textFieldCaretRect(lines, 27).x);
    assert.deepEqual(textFieldSelectionRects(lines, 6, 6), []);
});

void test('the scroll stays while the caret is in view, moves as little as shows it, and ends with the text', () => {
    const scroll = (offset: number, from: number, end = 375) => textFieldScroll(offset, from, from + 14, 198, end);

    // At the end of a long text, a press on a line in view leaves the text where it is.
    assert.equal(scroll(177, 361), 177);
    assert.equal(scroll(177, 242), 177);
    // Above and below the view.
    assert.equal(scroll(177, 160), 160);
    assert.equal(scroll(0, 200), 16);
    assert.equal(scroll(30, 0), 0);
    // Text deleted from the end, down to less than the field holds.
    assert.equal(scroll(177, 300, 314), 116);
    assert.equal(scroll(177, 20, 34), 0);
    // A field no taller than a line shows the line's top; one not laid out yet does not scroll.
    assert.equal(textFieldScroll(0, 0, 16, 15, 16), 0);
    assert.equal(textFieldScroll(40, 361, 375, 0, 375), 0);
});
