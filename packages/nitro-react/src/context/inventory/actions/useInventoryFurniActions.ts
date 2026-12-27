/**
 * The furni page's actions a view may call itself: picking a group, paging through its items, and
 * the search box and dropmenus. Requesting the list, offering to a trade and resetting the unseen
 * items talk to the server and go through `inventoryCommands` / `inventoryUnseenCommands`. Read off
 * the store once: a component using these re-renders for nothing.
 */
import { inventoryStore } from '../store/InventoryStore';

const state = inventoryStore.getState();

const actions = {
    selectFurniGroup: state.selectFurniGroup,
    setFurniSelectedItemIndex: state.setFurniSelectedItemIndex,
    setFurniFilterMain: state.setFurniFilterMain,
    setFurniFilterType: state.setFurniFilterType,
    setFurniFilterText: state.setFurniFilterText,
    setFurniSort: state.setFurniSort,
    resetFurniFilters: state.resetFurniFilters,
};

export const useInventoryFurniActions = () => actions;
