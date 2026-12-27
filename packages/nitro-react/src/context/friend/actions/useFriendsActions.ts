import { useFriendsStoreApi } from '../useFriendsStoreApi';

/** Actions never change, so they are read off the store: subscribing would re-render for nothing. */
export const useFriendsActions = () => {
    const state = useFriendsStoreApi().getState();

    return {
        setTooltip: state.setTooltip,
        setListSearchValue: state.setListSearchValue,
        setFilterValue: state.setFilterValue,
        setSelectedFriendIds: state.setSelectedFriendIds,
        setRelationshipDropdownId: state.setRelationshipDropdownId,
        setWindowRect: state.setWindowRect,
        toggleListSearchInput: state.toggleListSearchInput,
        toggleSelectedFriendId: state.toggleSelectedFriendId,
        tooltipHandlers: state.tooltipHandlers,
    };
};
