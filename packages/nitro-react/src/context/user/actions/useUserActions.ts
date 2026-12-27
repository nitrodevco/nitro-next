/**
 * `UserStore`'s account actions and the last worn effect. Read off the store once, so using these
 * causes no re-renders.
 */
import { userStore } from '../store/UserStore';

const state = userStore.getState();

const actions = {
    setTags: state.setTags,
    setRights: state.setRights,
    setNoobnessLevel: state.setNoobnessLevel,
    increasePetRespects: state.increasePetRespects,
    decreasePetRespects: state.decreasePetRespects,
    setChatPreferences: state.setChatPreferences,
    setPreferredChatStyle: state.setPreferredChatStyle,
    setChatSizePreference: state.setChatSizePreference,
    setUiFlags: state.setUiFlags,
    setRoomToolsCollapsed: state.setRoomToolsCollapsed,
    setRoomCameraFollowDisabled: state.setRoomCameraFollowDisabled,
    setRoomInvitesIgnored: state.setRoomInvitesIgnored,
    setOnlineIndicatorPreference: state.setOnlineIndicatorPreference,
    setUiFlag: state.setUiFlag,
    setNftChatStyles: state.setNftChatStyles,
    setPurchasableChatStyles: state.setPurchasableChatStyles,
    setPurchasableChatStyleOwned: state.setPurchasableChatStyleOwned,
    setBuildersClubSubscription: state.setBuildersClubSubscription,
    decreaseBuildersClubSecondsLeft: state.decreaseBuildersClubSecondsLeft,
    setMysteryBoxKeys: state.setMysteryBoxKeys,
    setLastWornEffect: state.setLastWornEffect,
};

export const useUserActions = () => actions;
