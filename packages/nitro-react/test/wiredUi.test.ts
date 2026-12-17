/**
 * Build 140's windows a wired opens for a user: what an input does to its window (`UnknownClass_875458`),
 * the keyboard's held keys and layouts (`UnknownClass_3ae1e1`, `UnknownClass_4371cd`), the cutscene's pages
 * and place (`UnknownClass_3f4bcb`, `UnknownClass_bf5e59`) and what the editor changes (`UnknownWiredUIPreset_*`).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createWiredUi, IWiredUi, WIRED_UI_CONFIRMATION, WIRED_UI_CUTSCENE, WIRED_UI_KEYBOARD, WIRED_UI_WARNING } from '@nitrodevco/nitro-packets';

import { beginWiredUiInput, editedWiredUiButtonLabel, isWiredUiInputAnsweredHere, isWiredUiSupported, layoutWiredKeyboard, normalizeWiredUiId, settleWiredUiInput, WIRED_KEYBOARD_AZERTY, WIRED_KEYBOARD_QWERTY, wiredCutsceneBounds, wiredCutscenePage, wiredKeyForPress, wiredKeyPick, WiredKeyPresses, wiredUiEditorDraft, wiredUiEditorResult, wiredUiInputCloses, wiredUiOptionInput } from '../src/wired/ui';

const W = 87;
const A = 65;
const Q = 81;
const T = 84;
const Z = 90;
const UP = 38;

const ui = (type: number, extra: Partial<IWiredUi> = {}): IWiredUi => ({ ...createWiredUi(7, type), ...extra });

void test('a dialog and a cutscene take one input until it is answered, a keyboard never waits', () => {
    const dialog = { ui: ui(WIRED_UI_CONFIRMATION), pendingRequestId: 0, sequence: 1 };
    const waiting = beginWiredUiInput(dialog, 3);

    assert.ok(waiting);
    assert.equal(waiting.pendingRequestId, 3);
    assert.equal(beginWiredUiInput(waiting, 4), undefined);

    // An answer to another request is none; its own frees the dialog, accepted or not.
    assert.equal(settleWiredUiInput(waiting, 9, true), waiting);
    assert.equal(settleWiredUiInput(waiting, 3, true)?.pendingRequestId, 0);

    const cutscene = { ui: ui(WIRED_UI_CUTSCENE), pendingRequestId: 5, sequence: 1 };

    assert.equal(settleWiredUiInput(cutscene, 5, true), undefined);
    assert.equal(settleWiredUiInput(cutscene, 5, false)?.pendingRequestId, 0);

    const keyboard = { ui: ui(WIRED_UI_KEYBOARD), pendingRequestId: 0, sequence: 1 };

    assert.equal(beginWiredUiInput(keyboard, 6), keyboard);
});

void test('an input no trigger waits for is settled by the client, which closes all but a keyboard', () => {
    const confirmation = ui(WIRED_UI_CONFIRMATION);
    const cutscene = ui(WIRED_UI_CUTSCENE, { uiId: 'intro', options: [ { id: 'yes', text: 'Yes' }, { id: '', text: 'No' } ] });

    assert.equal(isWiredUiInputAnsweredHere(confirmation, 'primary', [ 'confirmation.primary' ]), false);
    assert.equal(isWiredUiInputAnsweredHere(confirmation, 'secondary', [ 'confirmation.primary' ]), true);
    assert.equal(wiredUiOptionInput(cutscene, 0), 'yes');
    assert.equal(wiredUiOptionInput(cutscene, 1), '2');
    assert.equal(isWiredUiInputAnsweredHere(cutscene, 'yes', [ 'cutscene.intro.yes' ]), false);
    assert.equal(isWiredUiInputAnsweredHere(cutscene, 'yes', [ 'cutscene.other.yes' ]), true);
    assert.equal(wiredUiInputCloses(ui(WIRED_UI_KEYBOARD), 'key_w'), false);
    assert.equal(wiredUiInputCloses(ui(WIRED_UI_KEYBOARD), 'close'), true);
    assert.equal(wiredUiInputCloses(confirmation, 'primary'), true);
    assert.equal(isWiredUiSupported(4), false);
});

void test('a held key repeats after half a second, then ten times a second, and only the last one does', () => {
    const sent: string[] = [];
    const presses = new WiredKeyPresses(ui(WIRED_UI_KEYBOARD), input => sent.push(input));

    presses.press(W, true, 0);
    presses.press(W, true, 10);
    presses.repeat(499);
    assert.deepEqual(sent, [ 'key_up' ]);
    presses.repeat(500);
    presses.repeat(550);
    presses.repeat(600);
    assert.deepEqual(sent, [ 'key_up', 'key_up', 'key_up' ]);

    // W and the up arrow look pressed together.
    assert.deepEqual(presses.pressedAmong([ W, UP, A ]), [ W, UP ]);

    presses.press(32, false, 600);
    presses.repeat(1100);
    assert.deepEqual(sent.slice(3), [ 'key_space', 'key_space' ]);

    presses.releaseMouse();
    assert.ok(presses.isHolding);
    presses.release(W, true);
    assert.equal(presses.isHolding, false);

    // Q is not on this keyboard.
    presses.press(Q, true, 0);
    assert.equal(presses.isHolding, false);
});

void test('a key held by the mouse and the keyboard goes up with the second of them, and none repeats unless it is set to', () => {
    const sent: string[] = [];
    const presses = new WiredKeyPresses(ui(WIRED_UI_KEYBOARD, { repeatTriggerWhenPressed: false }), input => sent.push(input));

    presses.press(UP, false, 0);
    presses.press(UP, true, 1);
    presses.releaseMouse();
    assert.ok(presses.isHolding);
    presses.repeat(5000);
    assert.deepEqual(sent, [ 'key_up' ]);
    presses.releaseAll();
    assert.equal(presses.isHolding, false);
});

void test('W, A, S and D are where the user\'s keyboard has them, and the keypad\'s digits are digits', () => {
    const keyboard = ui(WIRED_UI_KEYBOARD, { keys: [ UP, 37, 39, 40, 49 ] });
    const shown = layoutWiredKeyboard(keyboard).keys.map(key => key.code);

    assert.equal(wiredKeyForPress(keyboard, shown, W, WIRED_KEYBOARD_QWERTY), W);
    assert.equal(wiredKeyForPress(keyboard, shown, Z, WIRED_KEYBOARD_AZERTY), W);
    assert.equal(wiredKeyForPress(keyboard, shown, Q, WIRED_KEYBOARD_AZERTY), A);
    assert.equal(wiredKeyForPress(keyboard, shown, 97, WIRED_KEYBOARD_QWERTY), 49);
    assert.equal(wiredKeyForPress(keyboard, shown, T, WIRED_KEYBOARD_QWERTY), undefined);
});

void test('more than five choices are paged by four, and the window keeps clear of the cinematic bars', () => {
    assert.deepEqual(wiredCutscenePage(5, 0), { paged: false, pageCount: 1, start: 0, count: 5 });
    assert.deepEqual(wiredCutscenePage(6, 1), { paged: true, pageCount: 2, start: 4, count: 2 });
    assert.deepEqual(wiredCutsceneBounds({ width: 1000, height: 600 }, false), { x: 240, width: 520, maxHeight: 508, bottom: 520 });
    assert.deepEqual(wiredCutsceneBounds({ width: 400, height: 600 }, true), { x: 16, width: 368, maxHeight: 432, bottom: 516 });
});

void test('the editor keeps what its type has', () => {
    const warning = wiredUiEditorDraft(ui(WIRED_UI_WARNING, { title: 'Stop', uiId: 'x', options: [ { id: 'a', text: 'a' } ] }));

    assert.equal(warning.title, 'Stop');
    assert.deepEqual(warning.options, []);
    assert.deepEqual(wiredUiEditorDraft(ui(WIRED_UI_CUTSCENE)).options, [ { id: '', text: '' } ]);
    assert.deepEqual(wiredUiEditorDraft(ui(WIRED_UI_KEYBOARD, { keys: [ T, UP ] })).keys, [ UP ]);
    assert.equal(wiredUiEditorResult(ui(WIRED_UI_CUTSCENE, { uniqueGroupOverrideId: 'g' })).uniqueGroupOverrideId, '');
    assert.equal(normalizeWiredUiId('My Scene'), 'my_scene');
    assert.equal(editedWiredUiButtonLabel('', 'OK', 'OK'), '');
    assert.equal(editedWiredUiButtonLabel('OK', 'OK', 'OK'), 'OK');

    const bound = ui(WIRED_UI_KEYBOARD);

    assert.deepEqual(wiredKeyPick(bound, W), { selected: true, pickable: false, input: 'keyboard.key_up' });
    assert.equal(wiredKeyPick(bound, T).pickable, false);
});
