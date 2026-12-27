/**
 * The view-side trading actions: the countdown tick the command schedules, and the collectibles
 * page's pick. Trade buttons talk to the server and go through `inventoryTradingCommands`. Read off
 * the store once: a component using these re-renders for nothing.
 */
import { inventoryStore } from '../store/InventoryStore';

const state = inventoryStore.getState();

const actions = {
    setTradingCountdown: state.setTradingCountdown,
    selectTradingNft: state.selectTradingNft,
    setTradingNameScamWarning: state.setTradingNameScamWarning,
};

export const useInventoryTradingActions = () => actions;
