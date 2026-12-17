/**
 * The achievement resolution furni's windows - AS3 `quest/AchievementsResolutionController` with its
 * `AchievementResolutionProgressView` and `AchievementResolutionCompletedView`: the achievements a
 * furni offers and the one picked, how far the running resolution is, and the badge of the one just
 * reached. Each window is built once and only hidden by its close, so it opens again where it was left.
 */
import type { AchievementResolutionCompletedMessageType, AchievementResolutionProgressMessageType, AchievementResolutionsMessageType } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

/** When the packet came in, by `performance.now()`: its `endTime` counts down from there. */
type Received<T> = T & { receivedAt: number };

export interface ResolutionWindowPosition {
    x: number;
    y: number;
}

interface AchievementResolutionsState {
    /** `_stuffId`, `_achievements` and `_endTime`, as the last list with an achievement in it left them. */
    picker: Received<AchievementResolutionsMessageType> | null;
    pickerVisible: boolean;
    /** Where the picker stands; centred (`prepareWindow`) while it has not been anywhere. */
    pickerPosition: ResolutionWindowPosition | undefined;
    /** `_selectedAchievementId`. */
    selectedAchievementId: number;
    /** `AchievementResolutionProgressView`'s resolution. */
    progress: Received<AchievementResolutionProgressMessageType> | null;
    progressVisible: boolean;
    /** Where the progress window stands; centred again for another achievement (`initializeWindow`). */
    progressPosition: ResolutionWindowPosition | undefined;
    /** `AchievementResolutionCompletedView` while it is up. */
    completed: Received<AchievementResolutionCompletedMessageType> | null;
}

interface AchievementResolutionsActions {
    reset: () => void;
    showPicker: (picker: Received<AchievementResolutionsMessageType>) => void;
    setPickerVisible: (pickerVisible: boolean) => void;
    setPickerPosition: (pickerPosition: ResolutionWindowPosition) => void;
    selectAchievement: (selectedAchievementId: number) => void;
    showProgress: (progress: Received<AchievementResolutionProgressMessageType>) => void;
    closeProgress: () => void;
    setProgressPosition: (progressPosition: ResolutionWindowPosition) => void;
    showCompleted: (completed: Received<AchievementResolutionCompletedMessageType>) => void;
    closeCompleted: () => void;
}

const initialState: AchievementResolutionsState = {
    picker: null,
    pickerVisible: false,
    pickerPosition: undefined,
    selectedAchievementId: -1,
    progress: null,
    progressVisible: false,
    progressPosition: undefined,
    completed: null,
};

export const createAchievementResolutionsStore = () => createStore<AchievementResolutionsState & AchievementResolutionsActions>()(set => ({
    ...initialState,
    reset: () => set(initialState),
    // `onResolutionAchievements`: the first achievement is picked; an empty list opens nothing.
    showPicker: (picker) => {
        if (!picker.achievements.length) return;

        set({ picker, pickerVisible: true, selectedAchievementId: picker.achievements[0].achievementId });
    },
    setPickerVisible: pickerVisible => set({ pickerVisible }),
    setPickerPosition: pickerPosition => set({ pickerPosition }),
    selectAchievement: selectedAchievementId => set({ selectedAchievementId }),
    // `AchievementResolutionProgressView.show`.
    showProgress: progress => set(state => ({
        progress,
        progressVisible: true,
        progressPosition: (state.progress?.achievementId === progress.achievementId) ? state.progressPosition : undefined,
    })),
    closeProgress: () => set({ progressVisible: false }),
    setProgressPosition: progressPosition => set({ progressPosition }),
    showCompleted: completed => set({ completed }),
    closeCompleted: () => set({ completed: null }),
}));

export const achievementResolutionsStore = createAchievementResolutionsStore();
