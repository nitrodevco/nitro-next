import { IHabboGroupDetails } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/**
 * The group details the client has been told about, and which of them the details window shows.
 * Every window that names a group works from this one record per group.
 */
type State = {
    /** By group id: enough to name a group furni's group without asking again. */
    detailsById: Record<number, IHabboGroupDetails>;
    /** 0 when the details window is closed. */
    infoGroupId: number;
    /** The window's join button is disabled from its click until the group's next answer, or the join failing. */
    infoJoinSent: boolean;
};

type Actions = {
    /**
     * Caches the answer, and takes it as the details window's group when the server asked for the
     * window to open.
     */
    setGroupDetails: (details: IHabboGroupDetails) => void;
    setGroupInfoJoinSent: (infoJoinSent: boolean) => void;
    closeGroupInfo: () => void;
    /** The group was deactivated, so forget it. */
    forgetGroup: (groupId: number) => void;
};

export const GroupDetailsSliceInitialState: State = {
    detailsById: {},
    infoGroupId: 0,
    infoJoinSent: false,
};

export type GroupDetailsSlice = State & Actions;

export const createGroupDetailsSlice: StateCreator<GroupDetailsSlice, [], [], GroupDetailsSlice> = set => ({
    ...GroupDetailsSliceInitialState,
    setGroupDetails: details => set(x => ({
        detailsById: { ...x.detailsById, [details.groupId]: details },
        infoGroupId: details.openDetails ? details.groupId : x.infoGroupId,
        infoJoinSent: (details.openDetails || (details.groupId === x.infoGroupId)) ? false : x.infoJoinSent,
    })),
    setGroupInfoJoinSent: infoJoinSent => set({ infoJoinSent }),
    closeGroupInfo: () => set({ infoGroupId: 0 }),
    forgetGroup: groupId => set((x) => {
        const detailsById = { ...x.detailsById };

        delete detailsById[groupId];

        return { detailsById, infoGroupId: (x.infoGroupId === groupId) ? 0 : x.infoGroupId };
    }),
});
