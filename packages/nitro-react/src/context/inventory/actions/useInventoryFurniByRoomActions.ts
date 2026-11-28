/**
 * `InventoryFurniByRoomSlice`'s view-side action - selecting a room of the list. The list, the
 * details and the pick-up go through `inventoryFurniByRoomCommands`. Read off the store once: a
 * component using these re-renders for nothing.
 */
import { inventoryStore } from '../store/InventoryStore';

const state = inventoryStore.getState();

const actions = {
    selectFurniByRoomRoom: state.selectFurniByRoomRoom,
};

export const useInventoryFurniByRoomActions = () => actions;
