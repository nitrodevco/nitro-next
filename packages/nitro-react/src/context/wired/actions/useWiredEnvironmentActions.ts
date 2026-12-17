/** `WiredEnvironmentSlice`'s action for the widget that shows the wired menu over a furni. Read off the store once. */
import { wiredStore } from '../store/WiredStore';

const state = wiredStore.getState();

const actions = {
    setFurniContextMenu: state.setFurniContextMenu,
};

export const useWiredEnvironmentActions = () => actions;
