/** How the simple alert fits its message and its illustration. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { TemplateElement } from '@nitrodevco/nitro-theme/template/templateData';
import { layoutTemplate } from '@nitrodevco/nitro-theme/template/templateLayout';

import { arrangeSimpleAlert } from '../../src/views/system/arrangeSimpleAlert';

const ILLUSTRATION = { width: 34, height: 87 };

const element = (tag: string, name: string, rect: [ number, number, number, number ], extra: Partial<TemplateElement> = {}): TemplateElement => ({ tag, name, x: rect[0], y: rect[1], width: rect[2], height: rect[3], vars: {}, children: [], params: { parentGraphics: true }, ...extra });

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

/** `simple_alert_xml` laid out with no subtitle and no link. */
const layout = (message: string, illustrated: boolean) => {
    const resize = { parentGraphics: true, accommodate: 'resize' } as const;
    const illustration = element('static_bitmap', 'illustration', [ 10, 8, 1, 1 ], { vars: { fit_size_to_contents: true } });
    const subtitle = element('label', 'subtitle', [ 0, 0, 54, 19 ]);
    const text = element('formatted_text', 'message', [ 0, 0, 282, 24 ], { caption: message, limits: [ 282, 282, null, null ], vars: { auto_size: 'left', multiline: true, word_wrap: true } });
    const messageList = element('scrollable_itemlist_vertical', 'message_list', [ 0, 19, 291, 24 ], { style: '100', children: [ text ] });
    const listTop = element('itemlist_vertical', 'list_top', [ 0, 0, 290, 43 ], { params: resize, children: [ subtitle, messageList ] });
    const separator = element('static_bitmap', 'separator', [ 0, 0, 1000, 13 ]);
    const button = element('button_thick', 'close_button', [ 82, 18, 126, 28 ]);
    const link = element('link', 'link', [ 14, 51, 262, 21 ]);
    const listBottom = element('itemlist_vertical', 'list_bottom', [ 0, 46, 290, 72 ], { params: resize, vars: { spacing: 5 }, children: [ separator, button, link ] });
    const list = element('itemlist_vertical', 'list', [ 10, 8, 290, 118 ], { params: { ...resize, reflectToParent: [ false, true ] }, vars: { spacing: 3 }, children: [ listTop, listBottom ] });
    const frame = element('frame', 'frame', [ 0, 0, 310, 163 ], { params: {}, margins: [ 1, 30, 1, 1 ], children: [ illustration, list ] });
    const named: Record<string, TemplateElement> = { illustration, list, list_top: listTop, list_bottom: listBottom, message_list: messageList, message: text, subtitle };
    const hidden = new Set([ subtitle, link, ...(illustrated ? [] : [ illustration ]) ]);

    const rects = layoutTemplate([ frame ], {
        captionOf: target => target.caption ?? '',
        measure,
        skinOf: (target: TemplateElement) => skins[`${target.tag}:${target.style}` as keyof typeof skins],
        visibleOf: target => !hidden.has(target),
        bitmapSizeOf: target => ((illustrated && (target === illustration)) ? ILLUSTRATION : undefined),
    }, undefined, windowOf => arrangeSimpleAlert(illustrated, false, 768)({ find: name => windowOf(named[name]), root: () => windowOf(frame) }));

    const rect = (target: TemplateElement) => {
        const found = rects.get(target);

        assert.ok(found);

        return found;
    };

    return { frame: rect(frame), illustration: rect(illustration), list: rect(list), listTop: rect(listTop), listBottom: rect(listBottom), message: rect(text) };
};

void test('a message shorter than the illustration leaves the alert as tall as the illustration', () => {
    const { frame, illustration, list, listTop, listBottom, message } = layout('Short', true);

    assert.ok(message.height < illustration.height);
    assert.equal(listTop.x, ILLUSTRATION.width + 10);
    assert.equal(listTop.height, ILLUSTRATION.height + 10);
    // The separator is under the illustration, not across it.
    assert.ok((list.y + listBottom.y) >= (illustration.y + illustration.height));
    assert.equal(list.height, listTop.height + 3 + listBottom.height);
    assert.equal(frame.height, list.height + 40);
});

void test('a message taller than the illustration sets the height', () => {
    const { frame, list, listTop, listBottom, message } = layout('x'.repeat(600), true);

    assert.ok(message.height > (ILLUSTRATION.height + 10));
    assert.equal(listTop.height, message.height);
    assert.equal(frame.height, listTop.height + 3 + listBottom.height + 40);
    assert.equal(frame.height, list.height + 40);
});

void test('an alert without an illustration is as tall as its message', () => {
    const { frame, listTop, listBottom, message } = layout('Short', false);

    assert.equal(listTop.x, 0);
    assert.equal(listTop.height, message.height);
    assert.equal(frame.height, message.height + 3 + listBottom.height + 40);
});
