/** Session-owned state of the achievement browser (`AchievementController`). */
import type { IAchievement } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

import { type AchievementCategory, buildCategories, updateCategories, withMaxProgress } from './achievementModel';

interface AchievementsState {
    /** `GetAchievementsComposer` was sent this session. */
    requested: boolean;
    /** Set once the list arrives and never rebuilt. */
    categories: AchievementCategory[] | undefined;
    /** The window was asked for before the list arrived. */
    openRequested: boolean;
    /** A category a link asked for before it could be selected. */
    pendingCategory: string | undefined;
    /** Empty before a category is picked. */
    category: string;
    selectedId: number | undefined;
    /** The achievements updated while not selected. */
    unseen: IAchievement[];
    score: number;
    /** The next level, shown once the two second transition ends. */
    pending: IAchievement | undefined;
}

interface AchievementsActions {
    reset: () => void;
    request: () => boolean;
    show: () => void;
    setList: (achievements: IAchievement[], defaultCategory: string, newCodes?: string[]) => void;
    selectCategoryLink: (code: string) => void;
    pickCategory: (code: string) => void;
    selectAchievement: (id: number) => void;
    back: () => void;
    update: (achievement: IAchievement) => boolean;
    finishTransition: () => void;
    close: () => void;
    setScore: (score: number) => void;
}

const initialState: AchievementsState = {
    requested: false,
    categories: undefined,
    openRequested: false,
    pendingCategory: undefined,
    category: '',
    selectedId: undefined,
    unseen: [],
    score: 0,
    pending: undefined,
};

export const selectedAchievement = (state: AchievementsState) => state.categories
    ?.find(entry => entry.code === state.category)?.achievements.find(entry => entry.achievementId === state.selectedId);

export const createAchievementsStore = () => createStore<AchievementsState & AchievementsActions>()((set, get) => {
    // The first achievement of the category is selected.
    const pick = (categories: AchievementCategory[], code: string) => {
        const category = categories.find(entry => entry.code === code);

        if (!category) return false;

        set({ category: category.code, selectedId: category.achievements[0]?.achievementId });

        return true;
    };

    return {
        ...initialState,
        reset: () => set(initialState),
        request: () => {
            if (get().requested || get().categories) return false;

            set({ requested: true });

            return true;
        },
        show: () => {
            if (!get().categories) set({ openRequested: true });
        },
        setList: (achievements, defaultCategory, newCodes = []) => {
            const state = get();
            const categories = state.categories ?? buildCategories(achievements, newCodes);

            if (!state.categories) set({ categories });

            if (!state.openRequested) return;

            set({ openRequested: false });

            if (pick(categories, state.pendingCategory ?? defaultCategory)) set({ pendingCategory: undefined });
        },
        selectCategoryLink: (code) => {
            const { categories } = get();

            if (!categories || !pick(categories, code)) set({ pendingCategory: code });
        },
        pickCategory: (code) => {
            const { categories } = get();

            if (categories) pick(categories, code);
        },
        selectAchievement: selectedId => set({ selectedId }),
        // The category's unseen entries are cleared and the overview returns.
        back: () => {
            const { category, unseen } = get();

            set({ unseen: category ? unseen.filter(entry => entry.category !== category) : unseen, category: '', selectedId: undefined });
        },
        // True when the two second transition timer starts.
        update: (achievement) => {
            const state = get();

            if (!state.categories) return false;

            const current = selectedAchievement(state);
            const selected = !!current && current.achievementId === achievement.achievementId;
            const unseen = !selected && !state.unseen.some(entry => entry.achievementId === achievement.achievementId)
                ? [ ...state.unseen, achievement ]
                : state.unseen;

            if (selected && achievement.level > current.level) {
                const running = !!state.pending;

                set({
                    unseen,
                    pending: achievement,
                    categories: updateCategories(state.categories, withMaxProgress(current)),
                });

                return !running;
            }

            set({ unseen, categories: updateCategories(state.categories, achievement) });

            return false;
        },
        finishTransition: () => {
            const { pending, categories } = get();

            if (!pending || !categories) return;

            set({ pending: undefined, selectedId: pending.achievementId, categories: updateCategories(categories, pending) });
        },
        // Only the unseen entries are cleared; the selection and transition stay.
        close: () => set({ unseen: [] }),
        setScore: score => set({ score }),
    };
});

export const achievementsStore = createAchievementsStore();
