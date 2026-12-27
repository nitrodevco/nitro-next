import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as markup from '../../src/chat/ChatMarkup';
import { layoutChatTabs } from '../../src/chat/ChatTabLayout';
import { layoutFlashTextLines } from '../../src/font/flash-text/flashTextBlock';
import { FlashTextFormat } from '../../src/font/flash-text/flashTextFormat';

// Chat markup: eight colours, and `[a]` table tabs in notification bubbles, then the column stops.

void test('the palette has the eight colours of the new client, in its order', () => {
    assert.deepEqual(markup.CHAT_COLOURS.map(([ name ]) => name), [ 'red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink' ]);
    assert.equal(markup.applyChatMarkupToElements('[pink]x[/pink]', 0), '<font color="#9C145B">x</font>');
    assert.equal(markup.applyChatMarkupToElements('[purple]x[/purple]', 0xFFFFFF), '<font color="#C19AFF">x</font>');
    assert.equal(markup.applyChatColourToChat('@orange@ hi', 0), '<font color="#9C3B00">hi</font>');
});

void test('[a] becomes the table tab marker only with table tabs on, trimming spaces around it', () => {
    const text = '[b]Inventory:[/b] [a] axe (x5)  [a] sword';

    assert.equal(markup.hasChatTableTabMarkup(text), true);
    assert.equal(markup.hasChatTableTabMarkup('[/a] no'), false);
    assert.equal(markup.applyChatMarkupToElements(text, 0, true), '<b>Inventory:</b><chat-table-tab/>axe (x5)<chat-table-tab/>sword');
    assert.equal(markup.applyChatMarkupToElements(text, 0, false), '<b>Inventory:</b> [a] axe (x5)  [a] sword');
    // A marker typed into the text is escaped first, so it stays text.
    assert.equal(markup.applyChatMarkupToElements('<chat-table-tab/>[a]', 0, true), '&lt;chat-table-tab/&gt;<chat-table-tab/>');
});

// Every character 6 px wide, `|` 2 px: what `getCellWidth` reads off the guard.
const format = { fontSize: 12 } as FlashTextFormat;
const measure = (text: string) => [ ...text ].reduce((width, char) => width + ((char === '|') ? 2 : 6), 0);
const measureLayout = (cells: string) => {
    const lines = layoutFlashTextLines([ { text: cells, format } ], {}, measure);

    return lines ? { lines, measure } : null;
};

void test('column stops are the widest cell of each column plus the gap', () => {
    const result = layoutChatTabs('ab<chat-table-tab/>c<chat-table-tab/>d\nabcd<chat-table-tab/>e<chat-table-tab/>', 1, measureLayout);

    // Column 0: max(2, 4) chars = 24 px + 8; column 1: 1 char = 6 px + 8.
    assert.deepEqual(result!.tabStops, [ 32, 46 ]);
    // The second row ends on a blank cell, so its last marker is dropped (`terminalRows`).
    assert.equal(result!.markup, 'ab\tc\td\nabcd\te');
});

void test('the gap scales with the chat font, a typed tab is four spaces', () => {
    const result = layoutChatTabs('a\tb<chat-table-tab/>c', 1.5, measureLayout);

    assert.deepEqual(result!.tabStops, [ (6 * 6) + 12 ]);
    assert.equal(result!.markup, 'a    b\tc');
});

void test('a tab advances the line to the next stop', () => {
    const [ line ] = layoutFlashTextLines([ { text: 'ab\tc\td', format } ], { tabStops: [ 32, 46 ] }, measure)!;

    assert.deepEqual(line.segments.map(segment => [ segment.text, segment.x, segment.width ]), [ [ 'ab', 0, 12 ], [ '\t', 12, 20 ], [ 'c', 32, 6 ], [ '\t', 38, 8 ], [ 'd', 46, 6 ] ]);
});
