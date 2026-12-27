/**
 * `RoomCustomUserNotificationSlice`'s actions, read off the store once: a component using these
 * re-renders for nothing.
 */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    openCustomUserNotification: state.openCustomUserNotification,
    closeCustomUserNotification: state.closeCustomUserNotification,
};

export const useRoomCustomUserNotificationActions = () => actions;
