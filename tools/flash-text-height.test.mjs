/**
 * A text's `textHeight` is Flash's `TextField.textHeight`: its lines at their exact heights in twips,
 * with the leading between them and no gutters - not the whole-pixel `lineHeight` they are drawn
 * apart times the lines. Ubuntu 11's lines are 12.3 px, so seven are 86.1 (87 rounded up, the WIRED
 * label bubble's `Math.ceil(textHeight)`), where whole-pixel lines made them 84; Ubuntu 13's are
 * 14.55 and its whole-pixel line 15, so the old height ran over rather than under. An `autoSize`
 * field is `textHeight` and the two gutters. A chat bubble truncates it with its margins
 * (`PooledChatBubble.recreate`'s `var height:int`), as Flash did.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import { Rectangle } from 'pixi.js';

import { createLoader, transpile } from './load-source.mjs';

const FT = new URL('../packages/nitro-theme/src/font/flash-text/', import.meta.url);
const FONTS = new URL('../packages/nitro-react/public/assets/fonts/', import.meta.url);

/** Transpiles a flash-text module and the relative modules it imports, each once. */
const modules = new Map();
const load = (url) => {
    if (modules.has(url.href)) return modules.get(url.href);

    const exports = {};

    modules.set(url.href, exports);
    runInNewContext(transpile(readFileSync(url, 'utf8')), { exports, console, atob, Uint8Array, Uint8ClampedArray, require: (name) => {
        assert.ok(name.startsWith('.'), `Unexpected dependency: ${name}`);

        return load(new URL(`${name}.ts`, url));
    } });

    return exports;
};

const { registerNativeFontBundle } = load(new URL('FlashTextRenderer.ts', FT));
const { renderTextBlock } = load(new URL('flashTextBlock.ts', FT));
const { HABBO_TEXT_STYLES } = load(new URL('habboTextStyles.ts', FT));
const { normalizeFlashTextFormat } = load(new URL('flashTextFormat.ts', FT));

registerNativeFontBundle('Ubuntu', '400', 'normal', JSON.parse(readFileSync(new URL('ubuntu-regular.air51.json', FONTS), 'utf8')));

/** `u_regular` (Ubuntu, advanced anti-aliasing) at `fontSize`. */
const ubuntu = fontSize => normalizeFlashTextFormat({ ...HABBO_TEXT_STYLES.u_regular, fontSize });
const linesOf = count => Array.from({ length: count }, (_, index) => `Line ${index + 1}`).join('\n');

await test('seven lines of Ubuntu 11 are 86.1 px high, not seven whole-pixel lines of 12', () => {
    const block = renderTextBlock(linesOf(7), ubuntu(11));

    assert.equal(block.lineLayout.length, 7);
    assert.equal(block.lineHeight, 12);
    assert.equal(block.textHeight, 86.1);
    assert.equal(Math.ceil(block.textHeight), 87);
    assert.equal(block.fieldHeight, block.textHeight + 4);
});

await test('one line is its ascent and descent: 13.4 for Ubuntu 12, 12.3 for Ubuntu 11', () => {
    assert.equal(renderTextBlock('Hello', ubuntu(12)).textHeight, 13.4);
    assert.equal(renderTextBlock('Hello', ubuntu(11)).textHeight, 12.3);
});

await test('a font whose whole-pixel line is taller than its exact one: seven lines of Ubuntu 13 are 101.85, not 105', () => {
    const block = renderTextBlock(linesOf(7), ubuntu(13));

    assert.equal(block.lineHeight, 15);
    assert.equal(block.textHeight, 101.85);
    assert.equal(block.fieldHeight, block.textHeight + 4);
});

await test('wrapped lines count the same as broken ones', () => {
    const format = ubuntu(11);
    const text = 'The quick brown fox jumps over the lazy dog again and again and again';
    const block = renderTextBlock(text, format, { wordWrap: true, width: 80 });
    const lines = block.lineLayout.length;

    assert.ok(lines > 2, `${lines} lines`);
    assert.equal(block.textHeight, Math.round(lines * 12.3 * 20) / 20);
});

await test('leading goes between the lines, not after the last', () => {
    const format = { ...ubuntu(11), leading: 3 };

    assert.equal(renderTextBlock('One', format).textHeight, 12.3);
    // 3 x 12.3 + 2 x 3.
    assert.equal(renderTextBlock(linesOf(3), format).textHeight, 42.9);
});

await test('lines of different sizes are each their own exact height', () => {
    const block = renderTextBlock([ { text: 'Small\n', format: ubuntu(11) }, { text: 'Big', format: ubuntu(14) } ], ubuntu(11));

    assert.ok(block.lineTops, 'laid out as mixed lines');
    // 12.3 + Ubuntu 14's 15.65.
    assert.equal(block.textHeight, 27.95);
    assert.equal(block.fieldHeight, block.textHeight + 4);
});

await test('a caller\'s own line height keeps whole lines of that height', () => {
    assert.equal(renderTextBlock(linesOf(3), ubuntu(11), { lineHeight: 20 }).textHeight, 60);
});

const chatLoad = createLoader();
const chatConstants = chatLoad(new URL('../packages/nitro-theme/src/chat/ChatConstants.ts', import.meta.url));
const { computeChatBubbleLayout } = chatLoad(new URL('../packages/nitro-react/src/chat/ChatBubbleContent.ts', import.meta.url), {
    '@nitrodevco/nitro-api': { RoomChatTypeEnum: {} },
    '@nitrodevco/nitro-theme/chat': chatConstants,
    'pixi.js': { Rectangle },
    '#base/utils': {},
});

/** A plain style: margins 6 / 2 / 12 / 6, a 1x1 background, no pointer, emblem or face. */
const plainStyle = {
    textFieldMargins: new Rectangle(6, 2, 12, 6),
    getBackgroundTexture: () => ({ width: 1, height: 1 }),
    isSystemStyle: false,
    isAnonymous: true,
    isNotification: false,
    usePixelPerfectNineSlice: false,
    pointerTexture: null,
    faceOffset: null,
    overlap: new Rectangle(0, 0, 0, 0),
    getEmblem: () => null,
    getEmblemOffset: () => null,
    getPointerLeftMargin: margin => margin,
    getPointerRightMargin: margin => margin,
};
const bubbleOf = (textHeight, lineCount) => computeChatBubbleLayout({ style: plainStyle, textWidth: 50, textHeight, lineCount, maxWidth: 300, pointerHeight: 0, fontSizeScale: 1, displayFontSizeScale: 1 });

await test('a chat bubble is its exact text height and margins, truncated', () => {
    // Ubuntu 12's lines are 13.4: whole-pixel lines (13 each) were a pixel short from the third line on,
    // and a text height rounded up would make every bubble a pixel tall.
    assert.equal(bubbleOf(13.4, 1).height, 13 + 8);
    assert.equal(bubbleOf(26.8, 2).height, 26 + 8);
    assert.equal(bubbleOf(40.2, 3).height, 40 + 8);
    assert.equal(bubbleOf(53.6, 4).height, 53 + 8);
    // The sprite holds the text field: `textHeight + margins.height` tall at `margins.y`.
    assert.equal(bubbleOf(26.8, 2).bubbleHeight, 2 + 26.8 + 6);
});
