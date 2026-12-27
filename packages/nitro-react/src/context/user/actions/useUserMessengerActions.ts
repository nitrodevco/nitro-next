/** `UserFriendsSlice`'s actions. Read off the store once, so using these causes no re-renders. */
import { userStore } from '../store/UserStore';

const state = userStore.getState();

const actions = {
    setFriendLimits: state.setFriendLimits,
    setFriendCategories: state.setFriendCategories,
    processFriends: state.processFriends,
    processFriendUpdates: state.processFriendUpdates,
    processFriendRequests: state.processFriendRequests,
    replaceFriendRequests: state.replaceFriendRequests,
    setFriendRequestsState: state.setFriendRequestsState,
    clearAnsweredFriendRequests: state.clearAnsweredFriendRequests,
    markFriendRequestsListShown: state.markFriendRequestsListShown,
    setFriendListTabHighlighted: state.setFriendListTabHighlighted,
    setSearchResults: state.setSearchResults,
    addFriendBarNotification: state.addFriendBarNotification,
    clearViewedFriendBarNotifications: state.clearViewedFriendBarNotifications,
};

export const useUserMessengerActions = () => actions;
