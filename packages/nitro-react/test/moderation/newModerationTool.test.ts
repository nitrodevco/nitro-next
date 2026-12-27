import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

import { charsAtWordIndexes, createNewModerationToolStore } from '../../src/context/moderation/store/NewModerationToolStore';
import { md5Hex } from '../../src/utils/md5';

const MESSAGE = 'Hello everyone, MODERATOR privileges are given to anyone reading';

void test('md5Hex is the MD5 of the text\'s UTF-8 bytes, as Flash hashes the room\'s owner and name', () => {
    for (const text of [ '', 'abc', 'owner-room', 'Größe-€ room', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'y'.repeat(130) ]) {
        assert.equal(md5Hex(text), createHash('md5').update(Buffer.from(text, 'utf8')).digest('hex'), JSON.stringify(text));
    }
});

void test('charsAtWordIndexes takes the character at the index of each space-split word long enough to have one', () => {
    assert.equal(charsAtWordIndexes('ab c  def', 0), 'acd');
    assert.equal(charsAtWordIndexes('ab c  def', 1), 'be');
    assert.equal(charsAtWordIndexes('', 0), '');
});

void test('findCodes keeps the first and second letters of the words, and goes on only when both are there', () => {
    const store = createNewModerationToolStore();

    assert.equal(store.getState().findCodes(MESSAGE), true);
    assert.equal(store.getState().secretCode1, 'HeMpagtar');
    assert.equal(store.getState().secretCode2, 'evOrrione');
    assert.equal(store.getState().findCodes('a b c'), false, 'no word has a second letter');
    assert.equal(store.getState().secretCode1, 'abc');
    assert.equal(store.getState().secretCode2, '');
});

void test('all five tabs done answers the first code once; any order, any repeat', () => {
    const store = createNewModerationToolStore();

    store.getState().findCodes(MESSAGE);

    for (const bit of [ 3, 0, 0, 1, 2 ]) assert.equal(store.getState().completeTab(bit), undefined);
    assert.equal(store.getState().completeTab(4), 'HeMpagtar');
    assert.equal(store.getState().completeTab(4), undefined);
    assert.equal(store.getState().completion, 0x1F);
});

void test('closing answers the second code only while no tab has done anything, and only once', () => {
    const store = createNewModerationToolStore();

    store.getState().findCodes(MESSAGE);
    store.setState({ showing: true });
    assert.equal(store.getState().closeTool(), 'evOrrione');
    assert.equal(store.getState().showing, false);

    store.setState({ showing: true });
    assert.equal(store.getState().closeTool(), undefined, 'already asked for');

    const used = createNewModerationToolStore();

    used.getState().findCodes(MESSAGE);
    used.getState().completeTab(1);
    assert.equal(used.getState().closeTool(), undefined, 'a tab did something');
    assert.equal(used.getState().secretCode2, 'evOrrione');
});
