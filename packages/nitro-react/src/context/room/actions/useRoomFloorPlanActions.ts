/**
 * `RoomFloorPlanSlice`'s actions, read off the store once: a component using these re-renders for
 * nothing.
 */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    setFloorPlanReceivedModel: state.setFloorPlanReceivedModel,
    setFloorPlanRows: state.setFloorPlanRows,
    setFloorPlanOccupiedTiles: state.setFloorPlanOccupiedTiles,
    setFloorPlanEntryPoint: state.setFloorPlanEntryPoint,
    setFloorPlanEntryPointDir: state.setFloorPlanEntryPointDir,
    setFloorPlanFixedWallsHeight: state.setFloorPlanFixedWallsHeight,
    setFloorPlanThickness: state.setFloorPlanThickness,
};

export const useRoomFloorPlanActions = () => actions;
