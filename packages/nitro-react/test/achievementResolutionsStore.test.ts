/**
 * The achievement resolution windows' state as AS3 `AchievementsResolutionController` and its views
 * keep it: what opens each window, what stays picked, and where a window opens again.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { AchievementResolutionProgressMessageType, AchievementResolutionsMessageType } from '@nitrodevco/nitro-packets';

import { createAchievementResolutionsStore } from '../src/context/achievements/store/AchievementResolutionsStore';

const offer = (...ids: number[]): AchievementResolutionsMessageType & { receivedAt: number } => ({
    stuffId: 90,
    achievements: ids.map(achievementId => ({ achievementId, level: 0, badgeId: `ACH_${achievementId}1`, requiredLevel: 1, state: 0 })),
    endTime: 3600,
    receivedAt: 0,
});

const progressOf = (achievementId: number, userProgress: number): AchievementResolutionProgressMessageType & { receivedAt: number } => ({
    stuffId: 90,
    achievementId,
    requiredLevelBadgeCode: `ACH_${achievementId}1`,
    userProgress,
    totalProgress: 10,
    endTime: 3600,
    receivedAt: 0,
});

void test('a list opens the picker on its first achievement, and an empty one opens nothing', () => {
    const store = createAchievementResolutionsStore();

    store.getState().showPicker(offer());
    assert.equal(store.getState().pickerVisible, false);

    store.getState().showPicker(offer(5, 6));
    assert.equal(store.getState().pickerVisible, true);
    assert.equal(store.getState().selectedAchievementId, 5);
});

// `_onMouseClick` hides the window for the confirmation; a Cancel only shows it again.
void test('a picker hidden for its confirmation is back where it was with the same achievement picked', () => {
    const store = createAchievementResolutionsStore();

    store.getState().showPicker(offer(5, 6));
    store.getState().selectAchievement(6);
    store.getState().setPickerPosition({ x: 12, y: 34 });
    store.getState().setPickerVisible(false);
    store.getState().setPickerVisible(true);

    assert.equal(store.getState().selectedAchievementId, 6);
    assert.deepEqual(store.getState().pickerPosition, { x: 12, y: 34 });
});

void test('the progress window keeps its place for the same achievement and is centred for another', () => {
    const store = createAchievementResolutionsStore();

    store.getState().showProgress(progressOf(5, 1));
    store.getState().setProgressPosition({ x: 12, y: 34 });
    store.getState().showProgress(progressOf(5, 2));
    assert.deepEqual(store.getState().progressPosition, { x: 12, y: 34 });
    assert.equal(store.getState().progress?.userProgress, 2);

    store.getState().closeProgress();
    store.getState().showProgress(progressOf(6, 0));
    assert.equal(store.getState().progressVisible, true);
    assert.equal(store.getState().progressPosition, undefined);
});
