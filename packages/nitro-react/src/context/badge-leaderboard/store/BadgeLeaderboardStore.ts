/**
 * The badge leaderboard store: the board picked, the page, and the page's data once the data server
 * has it (`BadgeLeaderboardController`). The data server's chunks are not view state and live in
 * `badgeLeaderboardCommands`.
 */
import type { IBadgeLeaderboardEntryData } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

export interface BadgeLeaderboardPageData {
    type: number;
    rarity: number;
    page: number;
    totalEntries: number;
    entries: IBadgeLeaderboardEntryData[];
    ownEntry: IBadgeLeaderboardEntryData | undefined;
}

type State = {
    shown: boolean;
    type: number;
    rarity: number;
    page: number;
    pageData: BadgeLeaderboardPageData | undefined;
    /** Bumped to make the hidden drop menu open its list. */
    menuOpenRequest: number;
};

type Actions = {
    /** Shows the window on the board and page, their data cleared. */
    showBoard: (type: number, rarity: number, page: number) => void;
    setPageData: (pageData: BadgeLeaderboardPageData) => void;
    requestMenuOpen: () => void;
    hide: () => void;
};

export type BadgeLeaderboardStore = State & Actions;

const INITIAL: State = { shown: false, type: 0, rarity: -1, page: 0, pageData: undefined, menuOpenRequest: 0 };

export const createBadgeLeaderboardStore = () => createStore<BadgeLeaderboardStore>()(set => ({
    ...INITIAL,
    showBoard: (type, rarity, page) => set({ shown: true, type, rarity, page, pageData: undefined }),
    setPageData: pageData => set({ pageData }),
    requestMenuOpen: () => set(x => ({ menuOpenRequest: x.menuOpenRequest + 1 })),
    hide: () => set({ shown: false }),
}));

export const badgeLeaderboardStore = createBadgeLeaderboardStore();
