/**
 * The windows the room's wired open for the user, the safety warning before the first of them, and the
 * editor of such a furni - what build 140's `UnknownClass_875458` keeps. Windows are kept by the furni that
 * opened them: one it shows again starts over, one it hides is gone.
 */
import type { IWiredUi } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { getTimer } from '#base/utils/getTimer';
import type { WiredUiWindow } from '#base/wired';

/** Build 147's `unk_3a1008`: how long a safety warning the room took away stays away, in ms. */
const WIRED_UI_SAFETY_SNOOZE_MS = 60000;

/** An editor that is open: the window as the server sent it, and a number of its own, so one opened again starts over. */
export interface WiredUiEditorState {
    ui: IWiredUi;
    sequence: number;
}

type State = {
    wiredUiWindows: Record<number, WiredUiWindow>;
    /** Numbers the inputs sent and the times a window was shown; runs on from room to room, so no answer meets a later request. */
    wiredUiSequence: number;
    wiredUiEditor: WiredUiEditorState | null;
    /** The furni whose editor was asked for and has not arrived, 0 for none. */
    wiredUiPendingEditorId: number;
    /** The furni whose save waits for its result, 0 for none. */
    wiredUiSavingId: number;
    wiredUiSafetyWarningVisible: boolean;
    /** The user has read the safety warning, which comes up once a session. */
    wiredUiSafetyAcknowledged: boolean;
    /** Build 147's `unk_6ebc842`: the `getTimer()` before which the safety warning does not come up. */
    wiredUiSafetySnoozedUntil: number;
};

type Actions = {
    patchWiredUi: (patch: Partial<State> | ((state: State) => Partial<State>)) => void;
    /** Puts the furni's window up, changed or - without one - away. */
    setWiredUiWindow: (furniId: number, window: WiredUiWindow | undefined) => void;
    nextWiredUiSequence: () => number;
};

/** What `clear` drops as the room goes. */
export const WiredUiSliceRoomState: Pick<State, 'wiredUiWindows' | 'wiredUiEditor' | 'wiredUiPendingEditorId' | 'wiredUiSavingId' | 'wiredUiSafetyWarningVisible'> = {
    wiredUiWindows: {},
    wiredUiEditor: null,
    wiredUiPendingEditorId: 0,
    wiredUiSavingId: 0,
    wiredUiSafetyWarningVisible: false,
};

const WiredUiSliceInitialState: State = {
    ...WiredUiSliceRoomState,
    wiredUiSequence: 0,
    wiredUiSafetyAcknowledged: false,
    wiredUiSafetySnoozedUntil: 0,
};

/**
 * What build 147's `clear` keeps of the safety warning as the room goes: one still up is taken down
 * with the room (`WiredUiSliceRoomState`) and does not come up again for a minute.
 */
export const wiredUiSafetySnooze = (state: Pick<State, 'wiredUiSafetyWarningVisible'>): Partial<Pick<State, 'wiredUiSafetySnoozedUntil'>> => (state.wiredUiSafetyWarningVisible
    ? { wiredUiSafetySnoozedUntil: getTimer() + WIRED_UI_SAFETY_SNOOZE_MS }
    : {});

export type WiredUiSlice = State & Actions;

export const createWiredUiSlice: StateCreator<WiredUiSlice, [], [], WiredUiSlice> = (set, get) => ({
    ...WiredUiSliceInitialState,
    patchWiredUi: patch => set(patch),
    setWiredUiWindow: (furniId, window) => set((x) => {
        const wiredUiWindows = { ...x.wiredUiWindows };

        if (window) wiredUiWindows[furniId] = window;
        else delete wiredUiWindows[furniId];

        return { wiredUiWindows };
    }),
    nextWiredUiSequence: () => {
        set(x => ({ wiredUiSequence: x.wiredUiSequence + 1 }));

        return get().wiredUiSequence;
    },
});
