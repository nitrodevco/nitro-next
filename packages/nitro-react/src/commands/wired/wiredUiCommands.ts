/**
 * The windows the room's wired open for the user and the editor of such a furni - build 140's
 * `UnknownClass_875458`: its packet handlers (`registerWiredUiHandlers`) and what the windows call.
 */
import { GetWiredUiEditorComposer, IWiredUi, SaveWiredUiComposer, WIRED_UI_KEYBOARD, WiredUiInputComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { systemStore } from '#base/context/system';
import { UiFlagEnum, userStore } from '#base/context/user';
import { getWiredHasWritePermission, wiredStore } from '#base/context/wired';
import { getTimer } from '#base/utils';
import { beginWiredUiInput, isWiredUiInputAnsweredHere, isWiredUiSupported, settleWiredUiInput, WIRED_UI_INPUT_CLOSE, wiredUiInputCloses } from '#base/wired';

const wiredUi = () => wiredStore.getState();

/**
 * `unk_363503`: the warning that the room's windows are its owner's, until the user has read it this
 * session. Build 147 leaves it down while the account skips it (`ignore_wired_ui_warning`) and for a
 * minute after a room took it away unread (`wiredUiSafetySnooze`).
 */
export const showWiredUiSafetyWarning = () => {
    const { wiredUiSafetyAcknowledged, wiredUiSafetyWarningVisible, wiredUiSafetySnoozedUntil } = wiredUi();

    if (wiredUiSafetyAcknowledged || wiredUiSafetyWarningVisible || (getTimer() < wiredUiSafetySnoozedUntil)) return;

    if (userStore.getState().uiFlags & UiFlagEnum.WiredUiWarningIgnored) return;

    wiredUi().patchWiredUi({ wiredUiSafetyWarningVisible: true });
};

/** The safety warning's callback: read for the rest of the session. */
export const acknowledgeWiredUiSafetyWarning = () => wiredUi().patchWiredUi({ wiredUiSafetyAcknowledged: true, wiredUiSafetyWarningVisible: false });

/** `WiredUiShow`: a window a wired opens - after the safety warning, unless it is only a keyboard. */
export const showWiredUi = (ui: IWiredUi) => {
    if (!isWiredUiSupported(ui.type)) return;

    if (ui.type !== WIRED_UI_KEYBOARD) showWiredUiSafetyWarning();

    wiredUi().setWiredUiWindow(ui.furniId, { ui, pendingRequestId: 0, sequence: wiredUi().nextWiredUiSequence() });
};

/** `WiredUiHide`. */
export const hideWiredUi = (furniId: number) => wiredUi().setWiredUiWindow(furniId, undefined);

/** `WiredUiInputResult`: the room's triggers took the input, or did not. */
export const settleWiredUiRequest = (furniId: number, requestId: number, accepted: boolean) => {
    const window = wiredUi().wiredUiWindows[furniId];

    if (window) wiredUi().setWiredUiWindow(furniId, settleWiredUiInput(window, requestId, accepted));
};

/** `unk_0e4a0c`: the user pressed something in the furni's window - a button, a key or a choice. */
export const sendWiredUiInput = (send: Send, furniId: number, input: string, value = '') => {
    const open = wiredUi().wiredUiWindows[furniId];

    if (!open) return;

    const requestId = wiredUi().nextWiredUiSequence();
    const waiting = beginWiredUiInput(open, requestId);

    if (!waiting) return;

    wiredUi().setWiredUiWindow(furniId, waiting);
    send(new WiredUiInputComposer({ furniId, requestId, input, value }));

    if (!isWiredUiInputAnsweredHere(open.ui, input, wiredUi().wiredUiInputs)) return;

    settleWiredUiRequest(furniId, requestId, true);

    if (wiredUiInputCloses(open.ui, input)) hideWiredUi(furniId);
};

/** The close button of a furni's window. */
export const closeWiredUi = (send: Send, furniId: number) => sendWiredUiInput(send, furniId, WIRED_UI_INPUT_CLOSE);

/** `WiredUiEditorOpen`: the server wants the furni's editor open; its content is asked for. */
export const requestWiredUiEditor = (send: Send, furniId: number) => {
    wiredUi().patchWiredUi({ wiredUiPendingEditorId: furniId });
    send(new GetWiredUiEditorComposer({ furniId }));
};

/** `WiredUiEditor`: the content that was asked for, and no other. */
export const openWiredUiEditor = (ui: IWiredUi) => {
    if ((ui.furniId !== wiredUi().wiredUiPendingEditorId) || !isWiredUiSupported(ui.type)) return;

    wiredUi().patchWiredUi({ wiredUiPendingEditorId: 0, wiredUiSavingId: 0, wiredUiEditor: { ui, sequence: wiredUi().nextWiredUiSequence() } });
};

/** The editor's cancel and close. */
export const closeWiredUiEditor = () => wiredUi().patchWiredUi({ wiredUiEditor: null });

/** `unk_ff9898`: the editor's save, for someone who may change the room's wired. */
export const saveWiredUiEditor = (send: Send, ui: IWiredUi) => {
    if (!wiredUi().wiredUiEditor || !getWiredHasWritePermission()) return;

    wiredUi().patchWiredUi({ wiredUiSavingId: ui.furniId });
    send(new SaveWiredUiComposer({ ui }));
};

/** `WiredUiSaveResult`: closes the editor, or says what was wrong with the content - or with asking for it. */
export const onWiredUiSaveResult = (furniId: number, errorCode: number) => {
    const { wiredUiSavingId, wiredUiPendingEditorId, patchWiredUi } = wiredUi();

    if ((furniId !== wiredUiSavingId) && (furniId !== wiredUiPendingEditorId)) return;

    patchWiredUi({ wiredUiPendingEditorId: 0, wiredUiSavingId: 0 });

    if (errorCode === 0) {
        closeWiredUiEditor();

        return;
    }

    const { getLocalizationValue, showAlert } = systemStore.getState();

    showAlert(getLocalizationValue('wiredfurni.error.title', 'wiredfurni.error.title'), getLocalizationValue(`wired.ui.error.${errorCode}`, `wired.ui.error.${errorCode}`));
};
