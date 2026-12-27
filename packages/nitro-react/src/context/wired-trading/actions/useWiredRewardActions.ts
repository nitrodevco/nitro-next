/** The reward popups' actions. Read off the store once, so using these causes no re-renders. */
import { wiredTradingStore } from '../store/WiredTradingStore';

const state = wiredTradingStore.getState();

const actions = {
    openRewardView: state.openRewardView,
    closeRewardView: state.closeRewardView,
};

export const useWiredRewardActions = () => actions;
