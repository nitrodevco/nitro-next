/**
 * The menu the room's wired put over a user or a furni (build 140): when a user's waits, shows or gives way
 * (`AvatarInfoWidget.unk_6b848d`), and how it fits its texts (`UnknownClass_706519`, `UnknownClass_0efbc4`).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { TemplateElement } from '@nitrodevco/nitro-theme/template/templateData';
import { layoutTemplate } from '@nitrodevco/nitro-theme/template/templateLayout';

import { arrangeWiredContextMenu } from '../src/views/room-widgets/object-menu/arrangeWiredContextMenu';
import { answerWiredUserMenu, holdWiredUserMenu, NO_WIRED_USER_MENU, wiredContextMenuWidth, wiredFurniMenuId } from '../src/wired/ui';

const options = [ { id: 1, name: 'Wave', enabled: true } ];

void test('a clicked user\'s menu waits for the answer, which opens it, the wired one or none', () => {
    const held = holdWiredUserMenu(NO_WIRED_USER_MENU, 4);

    assert.equal(held.heldIndex, 4);
    assert.equal(answerWiredUserMenu(held, { index: 4, openMenu: true, menu: [] }, 4), NO_WIRED_USER_MENU);
    assert.deepEqual(answerWiredUserMenu(held, { index: 4, openMenu: false, menu: [] }, 4), { heldIndex: 4 });
    assert.deepEqual(answerWiredUserMenu(held, { index: 4, openMenu: false, menu: options }, 4), { menu: { index: 4, options, openMenu: false } });

    // About someone else, or about nobody selected any more.
    assert.equal(answerWiredUserMenu(held, { index: 5, openMenu: true, menu: options }, 4), held);
    assert.equal(answerWiredUserMenu(held, { index: 4, openMenu: true, menu: options }, undefined), held);
    // Nothing was held back: the user's own menu is up already.
    assert.equal(answerWiredUserMenu(NO_WIRED_USER_MENU, { index: 4, openMenu: true, menu: options }, 4), NO_WIRED_USER_MENU);
});

void test('a wired menu stays while the same user is clicked again, until the answer', () => {
    const shown = answerWiredUserMenu(holdWiredUserMenu(NO_WIRED_USER_MENU, 4), { index: 4, openMenu: true, menu: options }, 4);
    const again = holdWiredUserMenu(shown, 4);

    assert.equal(again.menu, shown.menu);
    assert.deepEqual(answerWiredUserMenu(again, { index: 4, openMenu: false, menu: [] }, 4), { heldIndex: 4 });
    assert.equal(holdWiredUserMenu(shown, 5).menu, undefined);
    assert.equal(holdWiredUserMenu(shown, undefined), NO_WIRED_USER_MENU);
});

void test('a wall item\'s menu goes by its negated id', () => {
    assert.equal(wiredFurniMenuId(12, false), 12);
    assert.equal(wiredFurniMenuId(12, true), -12);
});

void test('the menu is as wide as its widest text, between 107 and 198', () => {
    assert.equal(wiredContextMenuWidth(20, 6, [ 30 ], 2), 107);
    assert.equal(wiredContextMenuWidth(119.2, 6, [ 30 ], 2), 136);
    assert.equal(wiredContextMenuWidth(20, 6, [ 120, 90 ], 2), 138);
    assert.equal(wiredContextMenuWidth(20, 6, [ 120, 90 ], 2, 9), 147);
    assert.equal(wiredContextMenuWidth(20, 6, [ 500 ], 2), 198);
});

const element = (tag: string, name: string, rect: [ number, number, number, number ], extra: Partial<TemplateElement> = {}): TemplateElement => ({ tag, name, x: rect[0], y: rect[1], width: rect[2], height: rect[3], vars: {}, children: [], ...extra });
const wrapped = { word_wrap: true, multiline: true, auto_size: 'center' };

/** `wired_context_menu`'s windows, with a row of `item_template` for each label. */
const menuOf = (labels: string[]) => {
    const rows = labels.map(caption => element('container', 'item_template', [ 0, 0, 194, 26 ], {
        params: { parentGraphics: true, scale: [ 'stretch', 'fixed' ] },
        children: [
            element('container_button', 'button', [ -3, -4, 200, 35 ], {
                params: { parentGraphics: true, scale: [ 'stretch', 'stretch' ] },
                children: [ element('text', 'label', [ 8, 9, 184, 16 ], { caption, vars: wrapped, params: { parentGraphics: true, scale: [ 'stretch', 'fixed' ] } }) ],
            }),
            element('background', 'separator', [ 0, 25, 194, 1 ], { params: { parentGraphics: true, scale: [ 'stretch', 'move' ] } }),
        ],
    }));
    const border = element('container', 'border', [ 0, 0, 198, 96 ], {
        params: { parentGraphics: true, reflectToParent: [ true, true ] },
        children: [
            element('text', 'title', [ 6, 7, 186, 16 ], { caption: 'Title', vars: wrapped, params: { parentGraphics: true, scale: [ 'stretch', 'fixed' ] } }),
            element('background', 'title_separator', [ 2, 27, 194, 1 ], { params: { parentGraphics: true, scale: [ 'stretch', 'fixed' ] } }),
            element('scrollable_itemlist_vertical', 'items', [ 2, 28, 194, 62 ], { style: '100', vars: { spacing: 0 }, params: { parentGraphics: true }, children: rows }),
        ],
    });

    return element('bubble', 'menu', [ 0, 0, 206, 100 ], { margins: [ 4, 4, 4, 4 ], children: [ border ] });
};

const skins = {
    'scrollable_itemlist_vertical:100': {
        width: 40,
        height: 40,
        elements: [
            element('itemlist_vertical', '_ITEMLIST', [ 0, 0, 31, 40 ], { tags: [ '_ITEMLIST' ], params: { parentGraphics: true, scale: [ 'stretch', 'stretch' ] } }),
            element('scrollbar_vertical', '_SCROLLBAR', [ 31, 0, 9, 40 ], { tags: [ '_SCROLLBAR' ], params: { parentGraphics: true, scale: [ 'move', 'stretch' ] } }),
        ],
    },
};

/** Six pixels to a letter, a line 14 high. */
const measure = (_: TemplateElement, text: string, wrapWidth?: number) => {
    const textWidth = text.length * 6;
    const lines = wrapWidth ? Math.ceil(textWidth / (wrapWidth - 4)) : 1;

    return { width: wrapWidth ?? (textWidth + 4), height: (lines * 14) + 4, textWidth, textHeight: lines * 14 };
};

const layout = (labels: string[]) => {
    const menu = menuOf(labels);
    const [ border ] = menu.children;
    const [ title, , items ] = border.children;
    const rects = layoutTemplate([ menu ], { captionOf: target => target.caption ?? '', measure, skinOf: (target: TemplateElement) => skins[`${target.tag}:${target.style}` as keyof typeof skins] }, undefined, (windowOf) => {
        const named: Record<string, TemplateElement> = { border, title, items, title_separator: border.children[1] };

        arrangeWiredContextMenu({ find: name => windowOf(named[name]), root: () => windowOf(menu) }, 'Title', labels, (_, text) => text.length * 6);
    });
    const rect = (target: TemplateElement) => {
        const found = rects.get(target);

        assert.ok(found);

        const { x, y, width, height } = found;

        return { x, y, width, height };
    };

    return { menu: rect(menu), border: rect(border), items: rect(items), scroll: rects.get(items)?.scroll, rows: items.children.map(row => ({ row: rect(row), button: rect(row.children[0]), label: rect(row.children[0].children[0]) })) };
};

void test('the rows fit the texts and the bubble fits the rows', () => {
    const { menu, border, items, scroll, rows } = layout([ 'Wave', 'A much longer option' ]);

    // 20 letters: 120 + 14, and the list's 2 on either side.
    assert.equal(border.width, 138);
    assert.equal(menu.width, 146);
    assert.deepEqual(items, { x: 2, y: 30, width: 134, height: 58 });
    assert.equal(scroll?.scrollbar, undefined);
    assert.deepEqual(rows[1].row, { x: 0, y: 29, width: 134, height: 29 });
    assert.deepEqual(rows[1].button, { x: -3, y: -4, width: 140, height: 38 });
    assert.equal(rows[1].label.width, 124);
    assert.equal(border.height, 30 + 58 + 22);
});

void test('more rows than 360 high scroll, beside the scrollbar', () => {
    const { border, items, scroll, rows } = layout(Array.from({ length: 20 }, () => 'A much longer option'));

    assert.equal(border.width, 147);
    assert.equal(items.height, 360);
    assert.equal(scroll?.scrollbar?.width, 9);
    assert.equal(rows[0].row.width, 134);
    assert.equal(scroll?.content.height, 20 * 29);
});
