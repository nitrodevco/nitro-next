/**
 * The wired trade actions a window may call itself; accepting, confirming and cancelling go through
 * `wiredTradingCommands`. Read off the store once, so using these causes no re-renders.
 */
import { wiredTradingStore } from '../store/WiredTradingStore';

const state = wiredTradingStore.getState();

const actions = {
    setTradeRequirementsVisible: state.setTradeRequirementsVisible,
};

export const useWiredTradeActions = () => actions;
