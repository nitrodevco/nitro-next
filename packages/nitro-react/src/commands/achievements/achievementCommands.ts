/**
 * Opening the achievements window, asking for the list and logging the player's picks
 * (`AchievementController`).
 */
import { EventLogComposer, GetAchievementsComposer } from '@nitrodevco/nitro-packets';

import { achievementsStore } from '#base/context/achievements';
import { Send } from '#base/context/communication';
import { systemStore } from '#base/context/system';

/** The list is asked for only until it arrives. */
export const requestAchievements = (send: Send) => {
    if (!achievementsStore.getState().request()) return;

    send(new GetAchievementsComposer({}));
};

/** The `achievements[/category]` link. */
export const openAchievements = (send: Send, category?: string) => {
    achievementsStore.getState().show();
    requestAchievements(send);
    systemStore.getState().showWindow('achievements');

    if (category) achievementsStore.getState().selectCategoryLink(category);
};

export const pickAchievementCategory = (send: Send, code: string) => {
    achievementsStore.getState().pickCategory(code);
    send(new EventLogComposer({ event: 'Achievements', data: code, action: 'Category selected', extraString: '', extraInt: 0 }));
};

export const pickAchievement = (send: Send, id: number) => {
    achievementsStore.getState().selectAchievement(id);
    send(new EventLogComposer({ event: 'Achievements', data: String(id), action: 'Achievement selected', extraString: '', extraInt: 0 }));
};
