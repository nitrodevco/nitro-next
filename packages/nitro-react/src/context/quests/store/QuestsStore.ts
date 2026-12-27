/**
 * The quest list (`QuestsList`): the quests of the last `QuestsMessage` (the seasonal calendar's
 * campaign left out) and whether the next one should open the window. An app-wide singleton, as the
 * packets arrive whether the window is up or not. Also the trackers (one per campaign chain), the
 * details window, the completed dialog and the toolbar's VIP quests promo, whose one button starts
 * the HC quest campaign.
 */
import type { IQuestMessageData } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

/** A tracker as its window stands; `commands/quests/questTrackerAnimation` moves it. */
export interface QuestTrackerState {
    quest: IQuestMessageData;
    /** How far right of its place in the column the window is, slid or dragged. */
    x: number;
    /** The completed tick's `success_pic_<n>` that shows, 0 for none. */
    successFrame: number;
    /** The `prompt_pic_<letter>` that shows in place of the quest's picture, if one does. */
    promptFrame: 'a' | 'b' | 'c' | 'd' | undefined;
}

interface QuestsState {
    quests: IQuestMessageData[];
    /** The next `QuestsMessage` opens the window. */
    openOnQuests: boolean;
    /** The quest the completed dialog is up for, if it is. */
    completed: IQuestMessageData | null;
    /** The visible trackers by `campaignChainCode`. */
    trackers: Record<string, QuestTrackerState>;
    /** The quest of the details window while it is up. */
    details: IQuestMessageData | null;
    /** The next `Quest` opens the details. */
    openForNextQuest: boolean;
    /** `vip_quests` is attached to the toolbar's extension column. */
    vipQuestsPromoAttached: boolean;
    /** The promo's own expanded state, so it outlives a detach (true at first). */
    vipQuestsPromoExpanded: boolean;
}

interface QuestsActions {
    reset: () => void;
    setQuests: (quests: IQuestMessageData[]) => void;
    setOpenOnQuests: (openOnQuests: boolean) => void;
    setCompleted: (completed: IQuestMessageData | null) => void;
    setTracker: (chainCode: string, tracker: QuestTrackerState | null) => void;
    setDetails: (details: IQuestMessageData | null) => void;
    setOpenForNextQuest: (openForNextQuest: boolean) => void;
    setVipQuestsPromoAttached: (vipQuestsPromoAttached: boolean) => void;
    setVipQuestsPromoExpanded: (vipQuestsPromoExpanded: boolean) => void;
}

export type QuestsStore = QuestsState & QuestsActions;

const initialState: QuestsState = { quests: [], openOnQuests: false, completed: null, trackers: {}, details: null, openForNextQuest: false, vipQuestsPromoAttached: false, vipQuestsPromoExpanded: true };

export const createQuestsStore = () => createStore<QuestsStore>()(set => ({
    ...initialState,
    reset: () => set(initialState),
    setQuests: quests => set({ quests }),
    setOpenOnQuests: openOnQuests => set({ openOnQuests }),
    setCompleted: completed => set({ completed }),
    setTracker: (chainCode, tracker) => set((state) => {
        const trackers = { ...state.trackers };

        if (tracker) trackers[chainCode] = tracker;
        else delete trackers[chainCode];

        return { trackers };
    }),
    setDetails: details => set({ details }),
    setOpenForNextQuest: openForNextQuest => set({ openForNextQuest }),
    setVipQuestsPromoAttached: vipQuestsPromoAttached => set({ vipQuestsPromoAttached }),
    setVipQuestsPromoExpanded: vipQuestsPromoExpanded => set({ vipQuestsPromoExpanded }),
}));

export const questsStore = createQuestsStore();
