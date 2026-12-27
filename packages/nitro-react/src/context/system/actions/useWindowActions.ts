/**
 * The window manager's actions: the windows the registry names, and the client-wide dialogs
 * (`alert`, `confirm`, `simpleAlert`). Read off the store once: a component using these re-renders
 * for nothing.
 */
import { systemStore } from '../store/SystemStore';

const state = systemStore.getState();

const actions = {
    toggleWindow: state.toggleWindow,
    showWindow: state.showWindow,
    hideWindow: state.hideWindow,
    updateWindowParams: state.updateWindowParams,
    bringWindowToFront: state.bringWindowToFront,
    showAlert: state.showAlert,
    showConfirm: state.showConfirm,
    showSimpleAlert: state.showSimpleAlert,
    closeDialog: state.closeDialog,
};

export const useWindowActions = () => actions;
