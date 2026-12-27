import { useStore } from 'zustand';

import { BadgeLeaderboardStore, badgeLeaderboardStore } from './store/BadgeLeaderboardStore';

export function useBadgeLeaderboardStore<T>(selector: (state: BadgeLeaderboardStore) => T) {
    return useStore(badgeLeaderboardStore, selector);
}
