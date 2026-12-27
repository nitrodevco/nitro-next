/**
 * `RoomTeleportRelinkSlice`'s actions the dialog's component calls, read off the store once: a
 * component using these re-renders for nothing.
 */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    closeTeleportRelink: state.closeTeleportRelink,
    selectTeleportRelinkTarget: state.selectTeleportRelinkTarget,
};

export const useRoomTeleportRelinkActions = () => actions;
