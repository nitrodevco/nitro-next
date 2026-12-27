/**
 * The messenger store's action a view calls itself: how far the avatar strip has scrolled. Zustand
 * actions never change, so they are read off the store once, and a component using these re-renders
 * for nothing.
 */
import { messengerStore } from '../store';

const state = messengerStore.getState();

const actions = {
    setAvatarScrollOffset: state.setAvatarScrollOffset,
};

export const useMessengerActions = () => actions;
