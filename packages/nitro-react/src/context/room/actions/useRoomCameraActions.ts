/**
 * `RoomCameraSlice`'s actions a component calls, read off the store once: a component using these
 * re-renders for nothing.
 */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    reactivateCameraFollowing: state.reactivateCameraFollowing,
};

export const useRoomCameraActions = () => actions;
