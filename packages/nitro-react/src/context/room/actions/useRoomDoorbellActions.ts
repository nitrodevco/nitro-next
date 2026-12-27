/** `RoomDoorbellSlice`'s actions, read off the store once: a component using these re-renders for nothing. */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    addDoorbellUser: state.addDoorbellUser,
    removeDoorbellUser: state.removeDoorbellUser,
};

export const useRoomDoorbellActions = () => actions;
