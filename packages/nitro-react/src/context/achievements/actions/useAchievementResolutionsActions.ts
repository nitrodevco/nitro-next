import { achievementResolutionsStore } from '../store/AchievementResolutionsStore';

const { reset, setPickerVisible, setPickerPosition, selectAchievement, closeProgress, setProgressPosition, closeCompleted } = achievementResolutionsStore.getState();

export const useAchievementResolutionsActions = () => ({ reset, setPickerVisible, setPickerPosition, selectAchievement, closeProgress, setProgressPosition, closeCompleted });
