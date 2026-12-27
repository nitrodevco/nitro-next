/**
 * One line of the "give reward" box. The chance is kept as the text that was typed
 * (`probabilityText`); the element parses it when it saves.
 */
export interface WiredRewardRowData {
    isBadge: boolean;
    code: string;
    probabilityText: string;
}

export const EMPTY_WIRED_REWARD_ROW: WiredRewardRowData = { isBadge: false, code: '', probabilityText: '' };

/** All `maxRewards` rows exist; `displayedRewards` of them are shown. */
export const createWiredRewardRows = (maxRewards: number): WiredRewardRowData[] =>
    Array.from({ length: maxRewards }, () => EMPTY_WIRED_REWARD_ROW);

/** How many rows show, kept within `0 .. maxRewards`. */
export const clampDisplayedRewards = (maxRewards: number, count: number): number => Math.max(0, Math.min(maxRewards, count));
