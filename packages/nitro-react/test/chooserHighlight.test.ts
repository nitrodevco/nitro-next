/**
 * `utils/chooserHighlight`: build 135's `RoomDesktop.unk_6d2c5e` - one chooser holds the highlight
 * at a time, and a chooser that lets go of a row it does not hold changes nothing - and
 * `RoomEngine.unk_5f0bea`'s avatar-only tint for a user or a bot.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';

import type { ChooserHighlight } from '../src/context/room/store/RoomChooserSlice';
import { chooserHighlightsAvatarOnly, nextChooserHighlight } from '../src/utils/chooserHighlight';

const FLOOR = RoomObjectCategoryEnum.Floor;
const UNIT = RoomObjectCategoryEnum.Unit;

const chair: ChooserHighlight = { owner: 'furniChooser', id: 5, category: FLOOR };

void test('a row takes the highlight, from nothing or from another chooser', () => {
    assert.deepEqual(nextChooserHighlight(undefined, 'furniChooser', { id: 5, category: FLOOR }), { changed: true, highlight: chair });
    assert.deepEqual(nextChooserHighlight(chair, 'furniAreaMenu', { id: 2, category: UNIT }), { changed: true, highlight: { owner: 'furniAreaMenu', id: 2, category: UNIT } });
    assert.deepEqual(nextChooserHighlight(chair, 'furniChooser', { id: 6, category: FLOOR }), { changed: true, highlight: { owner: 'furniChooser', id: 6, category: FLOOR } });
});

void test('letting go clears the highlight only for the chooser that holds it', () => {
    assert.deepEqual(nextChooserHighlight(chair, 'furniChooser', undefined), { changed: true, highlight: undefined });
    assert.deepEqual(nextChooserHighlight(chair, 'userChooser', undefined), { changed: false });
    assert.deepEqual(nextChooserHighlight(undefined, 'userChooser', undefined), { changed: false });
});

void test('the row a chooser already holds changes nothing; the same object from another chooser does', () => {
    assert.deepEqual(nextChooserHighlight(chair, 'furniChooser', { id: 5, category: FLOOR }), { changed: false });
    assert.deepEqual(nextChooserHighlight(chair, 'furniAreaMenu', { id: 5, category: FLOOR }), { changed: true, highlight: { ...chair, owner: 'furniAreaMenu' } });
    assert.deepEqual(nextChooserHighlight(chair, 'furniChooser', { id: 5, category: RoomObjectCategoryEnum.Wall }), { changed: true, highlight: { ...chair, category: RoomObjectCategoryEnum.Wall } });
});

void test('a user or a bot has its avatar tinted alone; a pet, a furni and an object not found all of it', () => {
    assert.equal(chooserHighlightsAvatarOnly(UNIT, 'user'), true);
    assert.equal(chooserHighlightsAvatarOnly(UNIT, 'bot'), true);
    assert.equal(chooserHighlightsAvatarOnly(UNIT, 'rentable_bot'), true);
    assert.equal(chooserHighlightsAvatarOnly(UNIT, 'pet'), false);
    assert.equal(chooserHighlightsAvatarOnly(UNIT, undefined), false);
    assert.equal(chooserHighlightsAvatarOnly(FLOOR, 'user'), false);
});
