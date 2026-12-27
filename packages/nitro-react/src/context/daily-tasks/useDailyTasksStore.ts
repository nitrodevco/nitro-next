import { useStore } from 'zustand';

import { DailyTasksStore, dailyTasksStore } from './store/DailyTasksStore';

export function useDailyTasksStore<T>(selector: (state: DailyTasksStore) => T) {
    return useStore(dailyTasksStore, selector);
}
