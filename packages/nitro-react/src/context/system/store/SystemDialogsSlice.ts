/**
 * The client-wide dialogs (`HabboWindowManagerComponent`), open over everything until they are
 * answered:
 *
 * - `alert` (`habbo_window_alert`): `onClose` hears `WE_OK` from the ok button and `WE_CANCEL` from
 *   the header close. Flash's `notify` is the same non-modal alert with its arguments in another
 *   order.
 * - `confirm` (`habbo_window_confirm`): `onConfirm` from the ok button, `onCancel` from the cancel
 *   link and the header close. `onClose` hears both.
 * - `simpleAlert` (`simple_alert`), always modal.
 *
 * `alertWithLink` is left out: no Flash class of this revision calls it.
 *
 * Texts are shown as given, so pass them translated. Flash's `simpleAlert` also takes parameters for
 * the `${key}` texts; here the caller resolves those first (`getLocalizationValue(key, '',
 * params)`).
 */
import { StateCreator } from 'zustand';

/** What a dialog's callback hears as the dialog is answered. */
export type SystemDialogCloseEvent = 'WE_OK' | 'WE_CANCEL';

export interface SystemDialogOptions {
    /** Modal, rather than on the desktop. */
    modal?: boolean;
    /**
     * Run as the dialog is answered and taken down: `WE_OK` from the ok button, `WE_CANCEL` from the
     * header close (and a confirmation's cancel link). A dialog taken down from outside
     * (`closeDialog`) runs no callback.
     */
    onClose?: (event: SystemDialogCloseEvent) => void;
}

export interface SystemConfirmOptions extends SystemDialogOptions {
    /** The cancel link or the header close. */
    onCancel?: () => void;
    /** The ok button's caption in place of the layout's. */
    okCaption?: string;
    /** A picture left of the text (its `assetUri`); the window is widened for it. */
    illustration?: string;
}

export interface SystemMessageDialog {
    id: number;
    kind: 'alert' | 'confirm';
    title: string;
    message: string;
    modal: boolean;
    /** The ok button. */
    onConfirm?: () => void;
    onCancel?: () => void;
    onClose?: (event: SystemDialogCloseEvent) => void;
    /** The ok button's caption in place of the layout's. */
    okCaption?: string;
    /** For confirmations: see `SystemConfirmOptions.illustration`. */
    illustration?: string;
}

/** The arguments of `simpleAlert`, in Flash's order. */
export interface SimpleAlert {
    caption: string;
    /** The red heading over the message; not shown when empty. */
    subtitle?: string;
    /** Markup is honoured. */
    message: string;
    /** The link under the button; shown only with a `linkUrl` or an `onLink` to follow. */
    linkTitle?: string;
    /** `event:<link>` goes to the client's link bus and closes the alert; anything else opens a web page. */
    linkUrl?: string;
    /** The picture's asset name (`assetUri`); no picture when left out. */
    illustration?: string;
    /** Run from the link when there is no `linkUrl`; the alert then closes. */
    onLink?: () => void;
    /** Run whenever the alert closes. */
    onClose?: () => void;
}

export interface SystemSimpleAlertDialog extends SimpleAlert {
    id: number;
    kind: 'simpleAlert';
}

export type SystemDialog = SystemMessageDialog | SystemSimpleAlertDialog;

/** The frame id a dialog stacks by. */
export const systemDialogFrameId = (id: number) => `system_dialog_${id}`;

type State = {
    /** Every open dialog, oldest first. */
    dialogs: SystemDialog[];
};

type Actions = {
    /** `alert`, modal with `modal`; answers the dialog's id. */
    showAlert: (title: string, message: string, options?: SystemDialogOptions) => number;
    /** `confirm`, modal with `modal`; answers the dialog's id. */
    showConfirm: (title: string, message: string, onConfirm: () => void, options?: SystemConfirmOptions) => number;
    /** `simpleAlert`; answers the dialog's id. */
    showSimpleAlert: (alert: SimpleAlert) => number;
    /** Takes the dialog down without running any of its callbacks, as `dispose()` from outside does. */
    closeDialog: (id: number) => void;
};

export const SystemDialogsSliceInitialState: State = {
    dialogs: [],
};

export type SystemDialogsSlice = State & Actions;

let nextDialogId = 1;

export const createSystemDialogsSlice: StateCreator<SystemDialogsSlice, [], [], SystemDialogsSlice> = (set) => {
    const add = (dialog: SystemDialog) => {
        set(x => ({ dialogs: [ ...x.dialogs, dialog ] }));

        return dialog.id;
    };

    return {
        ...SystemDialogsSliceInitialState,
        showAlert: (title, message, options) => add({ id: nextDialogId++, kind: 'alert', title, message, modal: options?.modal === true, onClose: options?.onClose }),
        showConfirm: (title, message, onConfirm, options) => add({ id: nextDialogId++, kind: 'confirm', title, message, modal: options?.modal === true, onConfirm, onCancel: options?.onCancel, onClose: options?.onClose, okCaption: options?.okCaption, illustration: options?.illustration }),
        showSimpleAlert: alert => add({ ...alert, id: nextDialogId++, kind: 'simpleAlert' }),
        closeDialog: id => set(x => (x.dialogs.some(dialog => dialog.id === id) ? { dialogs: x.dialogs.filter(dialog => dialog.id !== id) } : x)),
    };
};
