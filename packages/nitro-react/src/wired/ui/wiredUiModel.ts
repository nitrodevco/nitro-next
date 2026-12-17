/**
 * The rules of a window a wired opens for a user, shared by the windows and what runs them: build 140's
 * `UnknownClass_ece851` (its `inputPrefix` and `optionInputName`) and how `UnknownClass_875458` and the
 * windows themselves (`UnknownClass_32d2ac`, `UnknownClass_3ae1e1`, `UnknownClass_bf5e59`) settle an input.
 */
import { IWiredUi, WIRED_UI_CONFIRMATION, WIRED_UI_CUTSCENE, WIRED_UI_KEYBOARD, WIRED_UI_NOTIFICATION, WIRED_UI_WARNING } from '@nitrodevco/nitro-packets';

/** What a press on a window tells its trigger, besides a key or a choice. */
export const WIRED_UI_INPUT_CLOSE = 'close';
export const WIRED_UI_INPUT_PRIMARY = 'primary';
export const WIRED_UI_INPUT_SECONDARY = 'secondary';

/** One open window: what it shows and the input it waits to hear back about. */
export interface WiredUiWindow {
    ui: IWiredUi;
    /** The request its last input went out as, 0 while it waits for none. */
    pendingRequestId: number;
    /** Counts the times it was shown: each one starts the window over. */
    sequence: number;
}

/** `UnknownClass_875458.isSupported`: the types build 140 has a window for. */
export const isWiredUiSupported = (type: number): boolean => ((type >= WIRED_UI_NOTIFICATION) && (type <= WIRED_UI_KEYBOARD)) || (type === WIRED_UI_CUTSCENE);

/** The windows drawn as a dialog: notification, warning and confirmation. */
export const isWiredUiDialog = (type: number): boolean => (type >= WIRED_UI_NOTIFICATION) && (type <= WIRED_UI_CONFIRMATION);

/** `inputPrefix`: what the room's triggers know the window by. */
export const wiredUiInputPrefix = (ui: IWiredUi): string => {
    switch (ui.type) {
        case WIRED_UI_NOTIFICATION: return 'notification';
        case WIRED_UI_WARNING: return 'warning';
        case WIRED_UI_CONFIRMATION: return 'confirmation';
        case WIRED_UI_KEYBOARD: return 'keyboard';
        case WIRED_UI_CUTSCENE: return `cutscene.${ui.uiId}`;
        default: return '';
    }
};

/** `optionInputName`: a choice goes by its id, or its number from 1 when it has none. */
export const wiredUiOptionInput = (ui: IWiredUi, index: number): string => ui.options[index].id || String(index + 1);

/**
 * The window once it has sent an input as `requestId`, or `undefined` when it takes none now: a dialog and a
 * cutscene wait for the answer to the one before, a keyboard never waits.
 */
export const beginWiredUiInput = (window: WiredUiWindow, requestId: number): WiredUiWindow | undefined => {
    if (window.ui.type === WIRED_UI_KEYBOARD) return window;

    return window.pendingRequestId ? undefined : { ...window, pendingRequestId: requestId };
};

/**
 * The window once its input was answered - by the server, or by the client where no trigger waits for it.
 * `undefined` takes the window down, which only a cutscene does on an accepted choice; a dialog stays until
 * it is told to go.
 */
export const settleWiredUiInput = (window: WiredUiWindow, requestId: number, accepted: boolean): WiredUiWindow | undefined => {
    if (!window.pendingRequestId || (window.pendingRequestId !== requestId)) return window;

    if (accepted && (window.ui.type === WIRED_UI_CUTSCENE)) return undefined;

    return { ...window, pendingRequestId: 0 };
};

/**
 * `unk_0e4a0c`: whether the client answers the input itself. Nothing comes back for a keyboard's keys, nor
 * for an input none of the room's triggers listens for (`wiredUiInputs`).
 */
export const isWiredUiInputAnsweredHere = (ui: IWiredUi, input: string, wiredUiInputs: readonly string[]): boolean => (ui.type === WIRED_UI_KEYBOARD) || !wiredUiInputs.includes(`${wiredUiInputPrefix(ui)}.${input}`);

/** Whether an input the client answers itself also takes the window down: everything but a keyboard's keys. */
export const wiredUiInputCloses = (ui: IWiredUi, input: string): boolean => (input === WIRED_UI_INPUT_CLOSE) || isWiredUiDialog(ui.type) || (ui.type === WIRED_UI_CUTSCENE);
