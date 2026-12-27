/**
 * `WiredLinkSlice`'s action: patching the WIRED Link window's state. Read off the store once, so
 * using these causes no re-renders.
 */
import { wiredStore } from '../store/WiredStore';

const state = wiredStore.getState();

const actions = {
    patchWiredLink: state.patchWiredLink,
};

export const useWiredLinkActions = () => actions;
