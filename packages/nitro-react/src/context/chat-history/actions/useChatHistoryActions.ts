/**
 * The chat history window's actions. Actions never change, so they are read off the store once here:
 * subscribing would re-render for nothing.
 */
import { chatHistoryStore } from '../store/ChatHistoryStore';

const state = chatHistoryStore.getState();

const actions = {
    toggleOpen: state.toggleOpen,
    setOpen: state.setOpen,
};

export const useChatHistoryActions = () => actions;
