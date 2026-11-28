import { StateCreator } from 'zustand';

import { TeleportRelinkTarget } from '#base/utils';

/**
 * The teleport relink dialog while it is up - `UnknownClass_0f9d2a` of Habbo's build 116, which
 * the furni infostand's `relink` button opens on one teleport (`InfoStandWidget.unk_c24306`) and
 * holds until it is answered or closed. It is the room's: leaving the room takes it down
 * (`InfoStandWidget.dispose`), closing the infostand does not.
 */
export interface TeleportRelink {
    /** The teleport the button was pressed on. */
    sourceId: number;
    /** The user's other teleports in the room as the dialog opened, in the menu's order. */
    targets: TeleportRelinkTarget[];
    /** The menu's selection: 0 its "select" entry, `n` the target `n - 1`. */
    selection: number;
    /** `RelinkTeleportComposer` was sent and its answer has not arrived: nothing is picked, sent or closed meanwhile. */
    pending: boolean;
}

type State = {
    teleportRelink: TeleportRelink | undefined;
};

type Actions = {
    /** `InfoStandWidget.unk_c24306`: opens the dialog on a teleport, unless one is open. */
    openTeleportRelink: (sourceId: number, targets: TeleportRelinkTarget[]) => void;
    closeTeleportRelink: () => void;
    /** The menu's pick, or a furni of the list selected in the room - not while the answer is awaited. */
    selectTeleportRelinkTarget: (selection: number) => void;
    /** The dialog's request went out. */
    setTeleportRelinkPending: () => void;
};

export const RoomTeleportRelinkSliceInitialState: State = {
    teleportRelink: undefined,
};

export type RoomTeleportRelinkSlice = State & Actions;

export const createRoomTeleportRelinkSlice: StateCreator<RoomTeleportRelinkSlice, [], [], RoomTeleportRelinkSlice> = set => ({
    ...RoomTeleportRelinkSliceInitialState,
    openTeleportRelink: (sourceId, targets) => set(x => (x.teleportRelink ? x : { teleportRelink: { sourceId, targets, selection: 0, pending: false } })),
    closeTeleportRelink: () => set({ teleportRelink: undefined }),
    selectTeleportRelinkTarget: selection => set(x => ((!x.teleportRelink || x.teleportRelink.pending) ? x : { teleportRelink: { ...x.teleportRelink, selection } })),
    setTeleportRelinkPending: () => set(x => (x.teleportRelink ? { teleportRelink: { ...x.teleportRelink, pending: true } } : x)),
});
