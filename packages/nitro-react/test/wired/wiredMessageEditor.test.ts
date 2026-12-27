import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as editor from '../../src/wired/common/messageEditor';
import { BOT_MESSAGE_MAX_LENGTH, botTalkAction } from '../../src/wired/elements/action/BotTalk';
import { botTalkDirectToAvatarAction } from '../../src/wired/elements/action/BotTalkDirectToAvatar';
import { CHAT_MESSAGE_MAX_LENGTH, chatAction } from '../../src/wired/elements/action/Chat';
import { WiredElementContext } from '../../src/wired/WiredElement';
import { WiredTriggerable } from '../../src/wired/WiredTriggerable';

// The message editor (`MessageEditor*Preset`, `TextAreaPreset.insertText` / `wrapSelection`) and the
// boxes that use it: Show Message and the bot talk boxes (400 characters each; in the bot talk boxes
// int param 2 = hide bot name).

const triggerable = (stringParam: string, intParams: number[], textPlaceholders?: { placeholderNames: string[]; capturerNames: string[] }) => ({ stringParam, intParams, wiredContext: { textPlaceholders } }) as WiredTriggerable;
/** Nothing these boxes read or write asks for it. */
const context = {} as WiredElementContext;

void test('B wraps the selection, and a second B unwraps it', () => {
    const wrapped = editor.applyMessageEditorTag('hello world', 6, 11, 'b', 400);

    assert.deepEqual(wrapped, { text: 'hello [b]world[/b]', selectionStart: 9, selectionEnd: 14 });
    assert.deepEqual(editor.applyMessageEditorTag(wrapped.text, 9, 14, 'b', 400), { text: 'hello world', selectionStart: 6, selectionEnd: 11 });
});

void test('a tag that would pass the limit changes nothing; Align and placeholders insert at the caret', () => {
    assert.equal(editor.applyMessageEditorTag('x'.repeat(395), 0, 0, 'b', 400), null);
    assert.deepEqual(editor.insertMessageEditorText('ab', 1, 1, editor.MESSAGE_EDITOR_ALIGN_MARKER, 400), { text: 'a[a]b', selectionStart: 4, selectionEnd: 4 });
    assert.deepEqual(editor.insertMessageEditorText('hi you', 3, 6, editor.messageEditorPlaceholderToken('trigger_text'), 400), { text: 'hi $(trigger_text)', selectionStart: 18, selectionEnd: 18 });
    assert.equal(editor.insertMessageEditorText('x'.repeat(399), 0, 0, '[a]', 400), null);
});

void test('the palette has the eight colours, red first', () => {
    assert.deepEqual(editor.MESSAGE_EDITOR_COLOR_OPTIONS.map(option => option.tag), [ 'red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink' ]);
    assert.equal(editor.MESSAGE_EDITOR_DEFAULT_COLOR, editor.MESSAGE_EDITOR_COLOR_OPTIONS[0].color);
});

void test('the preview scales a wide bubble down and grows the area for a tall one', () => {
    assert.deepEqual(editor.messageEditorPreviewFit(200, 40, 672, 69), { scale: 1, areaHeight: 69, bottomPadding: 0 });
    assert.deepEqual(editor.messageEditorPreviewFit(1344, 100, 672, 69), { scale: 0.5, areaHeight: 69, bottomPadding: 0 });
    assert.deepEqual(editor.messageEditorPreviewFit(300, 120, 672, 69), { scale: 1, areaHeight: 120, bottomPadding: 5 });
});

void test('Show Message and the bot boxes take 400 characters and list the context placeholders', () => {
    assert.equal(CHAT_MESSAGE_MAX_LENGTH, 400);
    assert.equal(BOT_MESSAGE_MAX_LENGTH, 400);

    const form = chatAction.createForm(triggerable('hi', [ 0, 202, -1 ], { placeholderNames: [ 'trigger_text' ], capturerNames: [] }), context);

    assert.deepEqual(form.placeholderNames, [ 'trigger_text' ]);
    assert.deepEqual(chatAction.readIntParams!(form, context), [ 0, 202, -1 ]);
});

void test('the bot boxes read and write hide bot name as int param 2', () => {
    for (const action of [ botTalkAction, botTalkDirectToAvatarAction ]) {
        const form = action.createForm(triggerable('Frank\thello', [ 1, 2, 1 ], undefined), context);

        assert.equal(form.hideBotName, true);
        assert.deepEqual(form.placeholderNames, []);
        assert.deepEqual(action.readIntParams!(form, context), [ 1, 2, 1 ]);
        assert.deepEqual(action.readIntParams!({ ...form, hideBotName: false }, context), [ 1, 2, 0 ]);
        assert.equal(action.readStringParam!(form, context), 'Frank\thello');
    }
});
