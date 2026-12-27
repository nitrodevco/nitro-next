/**
 * The view-side pet actions (picking a pet). Asking for the list and placing a pet go through
 * `inventoryPetsCommands`. Read off the store once: a component using these re-renders for nothing.
 */
import { inventoryStore } from '../store/InventoryStore';

const state = inventoryStore.getState();

const actions = {
    selectPet: state.selectPet,
};

export const useInventoryPetsActions = () => actions;
