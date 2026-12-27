/**
 * Tab goes from a text field to the next one drawn. The hidden native field left it to the browser, which
 * took the keyboard to the page's next element: the client has none, so typing stopped.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Container } from 'pixi.js';

import { findNextTabField, focusNextTabField, registerTabField } from '../src/utils/textFieldTabOrder';

/** Two windows on the desktop: `chat` alone, and `form` with a row of `first` and `second` under a `third`. */
const desktop = () => {
    const root = new Container();
    const [ chat, form, third, row, first, second ] = Array.from({ length: 6 }, () => new Container());

    root.addChild(chat, form);
    form.addChild(third, row);
    row.addChild(first, second);

    return { root, chat, form, third, row, first, second };
};

void test('Tab goes to the next field drawn, and Shift+Tab to the one before', () => {
    const { root, chat, third, first, second } = desktop();
    const isField = (node: Container) => [ chat, third, first, second ].includes(node);

    assert.equal(findNextTabField(root, chat, isField, false), third);
    assert.equal(findNextTabField(root, third, isField, false), first);
    assert.equal(findNextTabField(root, first, isField, false), second);
    assert.equal(findNextTabField(root, second, isField, true), first);
    assert.equal(findNextTabField(root, first, isField, true), third);
});

void test('there is nothing after the last field nor before the first', () => {
    const { root, chat, second } = desktop();
    const isField = (node: Container) => [ chat, second ].includes(node);

    assert.equal(findNextTabField(root, second, isField, false), undefined);
    assert.equal(findNextTabField(root, chat, isField, true), undefined);
});

void test('a field in a hidden window is passed over, and one that is no stop itself still knows its place', () => {
    const { root, chat, third, row, first, second } = desktop();

    row.visible = false;

    assert.equal(findNextTabField(root, third, node => [ chat, third, first, second ].includes(node), false), undefined);

    row.visible = true;

    // A read-only field the user copies from: Tab does not stop at it, and goes on from it.
    assert.equal(findNextTabField(root, first, node => [ chat, third, second ].includes(node), false), second);
});

void test('a field takes the keyboard while it is registered', () => {
    const { chat, first, second } = desktop();
    const focused: string[] = [];
    const removeFirst = registerTabField(first, () => focused.push('first'));
    const removeSecond = registerTabField(second, () => focused.push('second'));

    focusNextTabField(chat, false);
    removeFirst();
    focusNextTabField(chat, false);
    removeSecond();
    focusNextTabField(chat, false);

    assert.deepEqual(focused, [ 'first', 'second' ]);
});
