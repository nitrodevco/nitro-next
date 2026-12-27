/** `RoomUsersSlice`'s actions, read off the store once: a component using these re-renders for nothing. */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    getUserDataByIndex: state.getUserByRoomObjectId,
    updateUsers: state.updateUsers,
    updateUser: state.updateUser,
    updateUserPartial: state.updateUserPartial,
    removeUser: state.removeUser,
    setBadges: state.setBadges,
};

export const useRoomUsersActions = () => actions;
