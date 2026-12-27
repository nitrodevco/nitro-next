/**
 * The raid protection window's action, which keeps the draft of its controls. Read off the store
 * once: a component using this re-renders for nothing.
 */
import { raidProtectionStore } from '../store/RaidProtectionStore';

const state = raidProtectionStore.getState();

const actions = {
    setDraft: state.setDraft,
};

export const useRaidProtectionActions = () => actions;
