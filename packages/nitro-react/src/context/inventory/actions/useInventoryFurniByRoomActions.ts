/** Read off the store once, so a component using these does not re-render for them. */
import { inventoryStore } from '../store/InventoryStore';

const state = inventoryStore.getState();

const actions = {
    selectFurniByRoomRoom: state.selectFurniByRoomRoom,
};

export const useInventoryFurniByRoomActions = () => actions;
