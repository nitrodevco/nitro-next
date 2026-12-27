/** `UserInfoSlice`'s actions. Read off the store once, so using these causes no re-renders. */
import { userStore } from '../store/UserStore';

const state = userStore.getState();

const actions = {
    setUserInfo: state.setUserInfo,
    setName: state.setName,
    setFigure: state.setFigure,
    setAccountSafetyLocked: state.setAccountSafetyLocked,
    setEmailVerified: state.setEmailVerified,
    setUseMinimizedOwnAvatarMenu: state.setUseMinimizedOwnAvatarMenu,
};

export const useUserInfoActions = () => actions;
