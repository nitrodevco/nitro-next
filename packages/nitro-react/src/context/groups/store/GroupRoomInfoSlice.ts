import { StateCreator } from 'zustand';

/**
 * The banner a group's base room shows over the room (`GroupRoomInfoCtrl`). Only the details of the
 * group the room names fill it.
 */
type State = {
    /** The group the room said it belongs to; 0 in a room with no group. */
    expectedGroupId: number;
    /** The group the banner is drawn for, once its details have arrived. */
    roomGroupId: number;
    /** The title bar alone, or the whole card. Every fill starts expanded. */
    expanded: boolean;
};

type Actions = {
    setGroupRoomExpectation: (groupId: number) => void;
    setGroupRoomInfo: (groupId: number) => void;
    toggleGroupRoomInfoExpanded: () => void;
    /** Leaving the room, and a deactivated group. */
    closeGroupRoomInfo: () => void;
};

export const GroupRoomInfoSliceInitialState: State = {
    expectedGroupId: 0,
    roomGroupId: 0,
    expanded: true,
};

export type GroupRoomInfoSlice = State & Actions;

const CLOSED = { expectedGroupId: 0, roomGroupId: 0, expanded: true };

export const createGroupRoomInfoSlice: StateCreator<GroupRoomInfoSlice, [], [], GroupRoomInfoSlice> = set => ({
    ...GroupRoomInfoSliceInitialState,
    setGroupRoomExpectation: groupId => set((groupId > 0) ? { expectedGroupId: groupId } : { ...CLOSED }),
    setGroupRoomInfo: groupId => set(x => ((x.expectedGroupId === groupId) ? { roomGroupId: groupId, expanded: true } : x)),
    toggleGroupRoomInfoExpanded: () => set(x => ({ expanded: !x.expanded })),
    closeGroupRoomInfo: () => set({ ...CLOSED }),
});
