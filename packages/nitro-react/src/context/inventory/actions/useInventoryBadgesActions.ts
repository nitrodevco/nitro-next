/**
 * The view-side badge actions (picking a badge). Putting one on or taking it off tells the server
 * too and goes through `inventoryBadgeCommands`. Read off the store once: a component using these
 * re-renders for nothing.
 */
import { inventoryStore } from '../store/InventoryStore';

const state = inventoryStore.getState();

const actions = {
    selectBadge: state.selectBadge,
    markBadgeThumbWindows: state.markBadgeThumbWindows,
};

export const useInventoryBadgesActions = () => actions;
