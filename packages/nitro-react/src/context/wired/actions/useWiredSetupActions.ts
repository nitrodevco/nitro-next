/**
 * `WiredSetupSlice`'s actions, for the wired box being edited. Read off the store once, so using
 * these causes no re-renders.
 */
import { wiredStore } from '../store/WiredStore';

const state = wiredStore.getState();

const actions = {
    openSetup: state.openSetup,
    closeSetup: state.closeSetup,
    patchSetup: state.patchSetup,
    patchSetupTriggerable: state.patchSetupTriggerable,
    setSetupForm: state.setSetupForm,
    setUpdateMode: state.setUpdateMode,
    setPendingVariablesListener: state.setPendingVariablesListener,
    setNonOwnerConfirmed: state.setNonOwnerConfirmed,
    setSetupPosition: state.setSetupPosition,
    setGuildMemberships: state.setGuildMemberships,
};

export const useWiredSetupActions = () => actions;
