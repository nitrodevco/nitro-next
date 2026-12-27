/**
 * The achievement resolution furni's windows: the achievements a furni offers and the one picked,
 * how far the running resolution is, and the badge of the one just reached
 * (`AchievementsResolutionController`). A close only hides a window, so it opens again where it was
 * left.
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
    /** The last list with an achievement in it. */
    picker: Received<AchievementResolutionsMessageType> | null;
    pickerVisible: boolean;
    /** Where the picker stands; centred until it has been somewhere. */
    pickerPosition: ResolutionWindowPosition | undefined;
    selectedAchievementId: number;
    progress: Received<AchievementResolutionProgressMessageType> | null;
    progressVisible: boolean;
    /** Where the progress window stands; centred again for another achievement. */
    progressPosition: ResolutionWindowPosition | undefined;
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
    // The first achievement is picked; an empty list opens nothing.
    showPicker: (picker) => {
        if (!picker.achievements.length) return;

        set({ picker, pickerVisible: true, selectedAchievementId: picker.achievements[0].achievementId });
    },
    setPickerVisible: pickerVisible => set({ pickerVisible }),
    setPickerPosition: pickerPosition => set({ pickerPosition }),
    selectAchievement: selectedAchievementId => set({ selectedAchievementId }),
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
