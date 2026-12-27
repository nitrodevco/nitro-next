/**
 * The two notifications docked in the toolbar's extension column rather than stacking as bubbles:
 *
 * - `club_gift_notification`: not shown when one is already up or the user put the last one off with
 *   "not now", which holds for the rest of the session.
 * - `safety_locked_notification`: not shown when one is up; `hideSafetyLockedNotification` takes it
 *   down.
 *
 * Only whether each is up is kept.
 */
import { StateCreator } from 'zustand';

type State = {
    clubGiftNotificationVisible: boolean;
    /** The "not now" link was pressed. */
    clubGiftNotificationCancelled: boolean;
    safetyLockedNotificationVisible: boolean;
};

type Actions = {
    showClubGiftNotification: () => void;
    /** `cancelled` for the "not now" link; the gift list button closes it without. */
    closeClubGiftNotification: (cancelled: boolean) => void;
    showSafetyLockedNotification: () => void;
    hideSafetyLockedNotification: () => void;
};

export const ToolbarNotificationSliceInitialState: State = {
    clubGiftNotificationVisible: false,
    clubGiftNotificationCancelled: false,
    safetyLockedNotificationVisible: false,
};

export type ToolbarNotificationSlice = State & Actions;

export const createToolbarNotificationSlice: StateCreator<ToolbarNotificationSlice, [], [], ToolbarNotificationSlice> = set => ({
    ...ToolbarNotificationSliceInitialState,
    showClubGiftNotification: () => set(x => ((x.clubGiftNotificationVisible || x.clubGiftNotificationCancelled) ? x : { clubGiftNotificationVisible: true })),
    closeClubGiftNotification: cancelled => set(x => ({ clubGiftNotificationVisible: false, clubGiftNotificationCancelled: x.clubGiftNotificationCancelled || cancelled })),
    showSafetyLockedNotification: () => set(x => (x.safetyLockedNotificationVisible ? x : { safetyLockedNotificationVisible: true })),
    hideSafetyLockedNotification: () => set(x => (x.safetyLockedNotificationVisible ? { safetyLockedNotificationVisible: false } : x)),
});
