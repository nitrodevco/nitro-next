/**
 * `RoomFriendRequestSlice`'s actions, read off the store once: a component using these re-renders
 * for nothing.
 */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    addRoomFriendRequest: state.addRoomFriendRequest,
    removeRoomFriendRequest: state.removeRoomFriendRequest,
};

export const useRoomFriendRequestActions = () => actions;
