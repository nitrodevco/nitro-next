/**
 * `RoomStackingHeightMapSlice`'s actions, read off the store once: a component using these
 * re-renders for nothing.
 */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    setHeightMap: state.setHeightMap,
    setHeightMapUpdates: state.setHeightMapUpdates,
    getTileHeight: state.getTileHeight,
    validateLocation: state.validateLocation,
};

export const useRoomStackingHeightMapActions = () => actions;
