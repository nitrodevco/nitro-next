/**
 * `NewModerationToolStore`'s action a view takes: what is typed into the tool's inputs, picked in
 * its radio and drop menu. What its buttons do is `newModerationToolCommands`. Read off the store once.
 */
import { newModerationToolStore } from '../store/NewModerationToolStore';

const state = newModerationToolStore.getState();

const actions = {
    updateNewModerationTool: state.updateNewModerationTool,
};

export const useNewModerationToolActions = () => actions;
