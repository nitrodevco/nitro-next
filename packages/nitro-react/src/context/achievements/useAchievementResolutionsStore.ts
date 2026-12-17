/** Reactive selectors for the achievement resolution furni's windows (AS3 `AchievementsResolutionController`). */
import { useStore } from 'zustand';

import { achievementResolutionsStore } from './store/AchievementResolutionsStore';

export const useAchievementResolutionsStore = <T>(selector: (state: ReturnType<typeof achievementResolutionsStore.getState>) => T) => useStore(achievementResolutionsStore, selector);
