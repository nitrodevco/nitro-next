/**
 * The hub window's own actions, its tab and its set. Actions never change, so they are read off the
 * store once: subscribing would re-render for nothing.
 */
import { habbiconsStore } from '../store/HabbiconsStore';

const state = habbiconsStore.getState();

const actions = {
    setHubTab: state.setHubTab,
    setHubCollectionId: state.setHubCollectionId,
};

export const useHabbiconHubActions = () => actions;
