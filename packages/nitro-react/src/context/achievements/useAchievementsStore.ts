import { useStore } from 'zustand';

import { achievementsStore } from './store/AchievementsStore';

export const useAchievementsStore = <T>(selector: (state: ReturnType<typeof achievementsStore.getState>) => T) => useStore(achievementsStore, selector);
