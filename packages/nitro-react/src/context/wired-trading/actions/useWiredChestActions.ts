/**
 * The chest actions a window may call itself: which of the chest's own windows are up. Opening,
 * closing and anything that talks to the server go through `wiredTradingCommands`. Read off the
 * store once, so using these causes no re-renders.
 */
import { wiredTradingStore } from '../store/WiredTradingStore';

const state = wiredTradingStore.getState();

const actions = {
    setChestSettings: state.setChestSettings,
    setChestNotificationSettings: state.setChestNotificationSettings,
    setChestUpgrade: state.setChestUpgrade,
};

export const useWiredChestActions = () => actions;
