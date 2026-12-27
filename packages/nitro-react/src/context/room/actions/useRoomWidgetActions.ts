/** `RoomWidgetSlice`'s actions, read off the store once: a component using these re-renders for nothing. */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    openRoomWidget: state.openRoomWidget,
    updateRoomWidgetData: state.updateRoomWidgetData,
    mergeRoomWidgetData: state.mergeRoomWidgetData,
    closeRoomWidget: state.closeRoomWidget,
    closeRoomWidgetsForObject: state.closeRoomWidgetsForObject,
    setFurnitureContextMenu: state.setFurnitureContextMenu,
};

export const useRoomWidgetActions = () => actions;
