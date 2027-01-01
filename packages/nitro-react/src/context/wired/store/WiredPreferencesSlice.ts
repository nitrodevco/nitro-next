/**
 * The account's wired preferences and the room's wired permissions. The preferences arrive in
 * `AccountPreferences` and go back in `WiredSetPreferences`; the permissions arrive in
 * `WiredPermissions` whenever the room's masks or the user's rights change.
 *
 * Neither is cleared on leaving a room (Flash keeps the last `WiredPermissions` until the next one),
 * which is harmless because the owner/staff test in `hasReadPermission` / `hasWritePermission` (see
 * `selectors/`) is always made against the current room.
 *
 * `playTestMode` starts `false` whatever the account says, because Flash only hands the account's
 * value to the room session; the value here changes through `:playtest` and the settings tab.
 */
import { StateCreator } from 'zustand';

/** The preferences `WiredSetPreferencesComposer` sends, under the store's names. */
export interface WiredPreferences {
    wiredMenuButton: boolean;
    wiredInspectButton: boolean;
    playTestMode: boolean;
    showAllNotifications: boolean;
    /** The style dialogs are drawn in; `''` is the default, which changes over the holidays. */
    wiredUiStyle: string;
}

type State = WiredPreferences & {
    wiredCanModify: boolean;
    wiredCanRead: boolean;
};

type Actions = {
    setWiredPreferences: (preferences: Partial<WiredPreferences>) => void;
    setWiredPermissions: (wiredCanModify: boolean, wiredCanRead: boolean) => void;
};

export const WiredPreferencesSliceInitialState: State = {
    wiredMenuButton: false,
    wiredInspectButton: false,
    playTestMode: false,
    showAllNotifications: false,
    wiredUiStyle: '',
    wiredCanModify: false,
    wiredCanRead: false,
};

export type WiredPreferencesSlice = State & Actions;

export const createWiredPreferencesSlice: StateCreator<WiredPreferencesSlice, [], [], WiredPreferencesSlice> = set => ({
    ...WiredPreferencesSliceInitialState,
    setWiredPreferences: preferences => set(preferences),
    setWiredPermissions: (wiredCanModify, wiredCanRead) => set({ wiredCanModify, wiredCanRead }),
});
