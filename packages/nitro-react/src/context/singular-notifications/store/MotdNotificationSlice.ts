/**
 * The message-of-the-day windows (`MOTDNotification`). Every `MOTDNotificationEvent` with messages
 * builds a new one, never reusing one that is up, and each stays until closed, so the slice keeps a
 * list.
 */
import { StateCreator } from 'zustand';

/** The messages of the packet that built it. */
export interface MotdNotification {
    id: number;
    messages: string[];
}

type State = {
    /** Every one that is up, oldest first. */
    motdNotifications: MotdNotification[];
};

type Actions = {
    showMotdNotification: (messages: string[]) => void;
    closeMotdNotification: (id: number) => void;
};

export const MotdNotificationSliceInitialState: State = {
    motdNotifications: [],
};

export type MotdNotificationSlice = State & Actions;

let nextMotdNotificationId = 1;

export const createMotdNotificationSlice: StateCreator<MotdNotificationSlice, [], [], MotdNotificationSlice> = set => ({
    ...MotdNotificationSliceInitialState,
    showMotdNotification: messages => set(x => ({ motdNotifications: [ ...x.motdNotifications, { id: nextMotdNotificationId++, messages } ] })),
    closeMotdNotification: id => set(x => ({ motdNotifications: x.motdNotifications.filter(notification => notification.id !== id) })),
});
