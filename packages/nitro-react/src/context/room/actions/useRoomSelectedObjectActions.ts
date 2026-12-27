/**
 * `RoomSelectedObjectSlice`'s actions, read off the store once: a component using these re-renders
 * for nothing.
 */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    setSelectedAvatarId: state.setSelectedAvatarId,
    setSelectedObjectId: state.setSelectedObjectId,
    setSelectedObjectCategory: state.setSelectedObjectCategory,
    setSelectedObject: state.setSelectedObject,
    setPlacedObject: state.setPlacedObject,
    setObjectPlacementSource: state.setObjectPlacementSource,
    setInfostandPlaceMoreFurni: state.setInfostandPlaceMoreFurni,
    requestOwnAvatarInfo: state.requestOwnAvatarInfo,
};

export const useRoomSelectedObjectActions = () => actions;
