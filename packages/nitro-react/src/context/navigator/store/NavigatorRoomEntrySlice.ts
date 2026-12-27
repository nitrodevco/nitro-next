import { IRoomInfo } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/**
 * The room-entry popup shown while a locked or password room is being entered:
 * - `doorbell`: ask to ring; `doorbell_rung`: rung, window hidden until the server answers;
 *   `doorbell_waiting`: the server acknowledged the ring; `doorbell_no_answer`: nobody let us in.
 * - `password`: ask for the password; `password_sent`: window hidden while the server checks it;
 *   `password_retry`: rejected.
 *
 * `doorbell_rung` and `password_sent` are hidden but not disposed: a later server reply shows the
 * same window again.
 */
export type NavigatorRoomEntryDialogMode = 'doorbell' | 'doorbell_rung' | 'doorbell_waiting' | 'doorbell_no_answer' | 'password' | 'password_sent' | 'password_retry';

export interface NavigatorRoomEntryDialog {
    room: IRoomInfo;
    mode: NavigatorRoomEntryDialogMode;
}

/** A modal message: localization keys for the title and body. */
export interface NavigatorAlert {
    titleKey: string;
    messageKey: string;
}

/** Where you are standing in the line into a full room. Only the active queue is held. */
export interface NavigatorRoomQueue {
    /** How many are ahead, plus you. */
    position: number;
    /** The spectator line rather than the visitor one. */
    spectator: boolean;
    /** Standing in the club lane, which moves faster. */
    clubQueue: boolean;
    /** There is another line to move to. */
    canChangeQueue: boolean;
}

/** Getting into a room: the doorbell or password window, the queue, and the alerts a refused entry shows. */
type State = {
    roomEntryDialog: NavigatorRoomEntryDialog | undefined;
    alert: NavigatorAlert | undefined;
    roomQueue: NavigatorRoomQueue | undefined;
    /**
     * The last web room request was a report (`navigator/report/<globalId>/<name>`), so the
     * `ConvertedRoomIdMessage` it asked for opens the room's report rather than forwarding there.
     * Flash never clears it.
     */
    webRoomReport: boolean;
    webRoomReportedName: string | null;
};

type Actions = {
    setRoomEntryDialog: (dialog: NavigatorRoomEntryDialog | undefined) => void;
    /** A no-op when no dialog is open, as disposed Flash windows ignore state changes. */
    setRoomEntryDialogMode: (mode: NavigatorRoomEntryDialogMode) => void;
    setAlert: (alert: NavigatorAlert | undefined) => void;
    setRoomQueue: (roomQueue: NavigatorRoomQueue | undefined) => void;
    setWebRoomReport: (webRoomReport: boolean, webRoomReportedName: string | null) => void;
};

export const NavigatorRoomEntrySliceInitialState: State = {
    roomEntryDialog: undefined,
    alert: undefined,
    roomQueue: undefined,
    webRoomReport: false,
    webRoomReportedName: null,
};

export type NavigatorRoomEntrySlice = State & Actions;

export const createNavigatorRoomEntrySlice: StateCreator<NavigatorRoomEntrySlice, [], [], NavigatorRoomEntrySlice> = set => ({
    ...NavigatorRoomEntrySliceInitialState,
    setRoomEntryDialog: roomEntryDialog => set({ roomEntryDialog }),
    setRoomEntryDialogMode: mode => set(x => (x.roomEntryDialog ? { roomEntryDialog: { ...x.roomEntryDialog, mode } } : {})),
    setAlert: alert => set({ alert }),
    setRoomQueue: roomQueue => set({ roomQueue }),
    setWebRoomReport: (webRoomReport, webRoomReportedName) => set({ webRoomReport, webRoomReportedName }),
});
