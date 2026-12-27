/**
 * The inventory's window-wide actions; each page has its own (`useInventoryFurniActions`, ...).
 * Zustand actions never change, so they are read off the store once, and a component using these
 * re-renders for nothing.
 */
import { inventoryStore } from '../store/InventoryStore';

const state = inventoryStore.getState();

const actions = {
    setLastPage: state.setLastPage,
};

export const useInventoryActions = () => actions;
