/**
 * The view-side bot actions (picking a bot). Asking for the list and placing a bot go through
 * `inventoryBotsCommands`. Read off the store once: a component using these re-renders for nothing.
 */
import { inventoryStore } from '../store/InventoryStore';

const state = inventoryStore.getState();

const actions = {
    selectBot: state.selectBot,
};

export const useInventoryBotsActions = () => actions;
