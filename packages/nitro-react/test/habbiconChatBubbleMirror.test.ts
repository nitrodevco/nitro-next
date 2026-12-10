/**
 * `IlluminaChatBubbleWidget.shouldMirrorHabbicon`: the messenger's chat bubble mirrors a habbicon
 * that faces away from the bubble's side, and never one that faces either way.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { shouldMirrorChatBubbleHabbicon } from '../src/utils/habbiconAssets';

void test('a habbicon without a facing is never mirrored', () => {
    assert.equal(shouldMirrorChatBubbleHabbicon(0, false), false);
    assert.equal(shouldMirrorChatBubbleHabbicon(0, true), false);
});

void test('an unflipped bubble faces right: a left-facing habbicon is mirrored', () => {
    assert.equal(shouldMirrorChatBubbleHabbicon(1, false), false);
    assert.equal(shouldMirrorChatBubbleHabbicon(-1, false), true);
});

void test('a flipped bubble faces left: a right-facing habbicon is mirrored', () => {
    assert.equal(shouldMirrorChatBubbleHabbicon(-1, true), false);
    assert.equal(shouldMirrorChatBubbleHabbicon(1, true), true);
});
