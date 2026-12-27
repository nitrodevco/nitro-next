import { StateCreator } from 'zustand';

/**
 * The window opened for a `CustomUserNotification` code (1 costume hopper, 2 VIP hopper, 3 VIP gate,
 * 4 and 5 a talent show respect vote with no stage or no audience). One at a time, and it goes with
 * the room.
 */
export type CustomUserNotificationType = 'costumehopper' | 'viphopper' | 'vipgate' | 'respectfailedstage' | 'respectfailedaudience';

const TYPES_BY_CODE: readonly CustomUserNotificationType[] = [ 'costumehopper', 'viphopper', 'vipgate', 'respectfailedstage', 'respectfailedaudience' ];

/** None for an unknown code. */
export const customUserNotificationTypeOf = (code: number): CustomUserNotificationType | undefined => TYPES_BY_CODE[code - 1];

type State = {
    customUserNotification: CustomUserNotificationType | undefined;
};

type Actions = {
    /** Does nothing while one is up. */
    openCustomUserNotification: (type: CustomUserNotificationType) => void;
    closeCustomUserNotification: () => void;
};

export const RoomCustomUserNotificationSliceInitialState: State = {
    customUserNotification: undefined,
};

export type RoomCustomUserNotificationSlice = State & Actions;

export const createRoomCustomUserNotificationSlice: StateCreator<RoomCustomUserNotificationSlice, [], [], RoomCustomUserNotificationSlice> = set => ({
    ...RoomCustomUserNotificationSliceInitialState,
    openCustomUserNotification: type => set(x => (x.customUserNotification ? x : { customUserNotification: type })),
    closeCustomUserNotification: () => set({ customUserNotification: undefined }),
});
