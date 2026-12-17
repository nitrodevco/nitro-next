/**
 * What the achievement resolution furni's windows ask and do - AS3 `AchievementsResolutionController`:
 * its save and reset confirmations, and the progress asked for again while its window is up.
 */
import { GetResolutionAchievementsComposer, ResetResolutionAchievementComposer } from '@nitrodevco/nitro-packets';

import { achievementResolutionsStore } from '#base/context/achievements';
import { Send } from '#base/context/communication';
import { systemStore } from '#base/context/system';

/** `_onMouseClick` on `save_button`: the picker makes way for the confirmation and is back when that is not confirmed. */
export const saveAchievementResolution = (send: Send) => {
    const { interpolate, showConfirm } = systemStore.getState();
    const { setPickerVisible } = achievementResolutionsStore.getState();

    setPickerVisible(false);
    showConfirm(interpolate('${resolution.confirmation.title}'), interpolate('${resolution.confirmation.text}'), () => {
        const { picker, selectedAchievementId } = achievementResolutionsStore.getState();

        if (picker) send(new GetResolutionAchievementsComposer({ objectId: picker.stuffId, selectedAchievementId }));
    }, { onCancel: () => setPickerVisible(true) });
};

/**
 * `AchievementResolutionProgressView.onResetButton` -> `resetResolution`: once confirmed the furni starts
 * over and is opened again, on its achievements. The progress window closes either way.
 */
export const resetAchievementResolution = (send: Send) => {
    const { progress, closeProgress } = achievementResolutionsStore.getState();
    const { interpolate, showConfirm } = systemStore.getState();

    if (!progress) return;

    const { stuffId } = progress;

    showConfirm(interpolate('${resolution.reset.confirmation.title}'), interpolate('${resolution.reset.confirmation.text}'), () => {
        send(new ResetResolutionAchievementComposer({ objectId: stuffId }));
        send(new GetResolutionAchievementsComposer({ objectId: achievementResolutionsStore.getState().progress?.stuffId ?? stuffId, selectedAchievementId: 0 }));
    });
    closeProgress();
};

/** `onLevelUp` and `onAchievement`: the progress window's achievement moved, so its progress is asked for again. */
export const refreshAchievementResolution = (send: Send, achievementId: number) => {
    const { progress, progressVisible } = achievementResolutionsStore.getState();

    if (!progress || !progressVisible || (progress.achievementId !== achievementId)) return;

    send(new GetResolutionAchievementsComposer({ objectId: progress.stuffId, selectedAchievementId: 0 }));
};
