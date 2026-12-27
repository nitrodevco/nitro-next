/**
 * The one word filter action a view calls: selecting a row of the list. The list itself changes only
 * from the server's answers. Read off the store once, so using these causes no re-renders.
 */
import { userStore } from '../store/UserStore';

const state = userStore.getState();

const actions = {
    setSelectedWordIndex: state.setSelectedWordIndex,
};

export const useUserWordFilterActions = () => actions;
