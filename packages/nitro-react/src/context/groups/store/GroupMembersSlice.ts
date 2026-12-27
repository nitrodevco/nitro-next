/**
 * The members window's one page. The server owns the paging: each answer replaces what is shown.
 * Besides the page, the group the window was opened for, whether a search is in flight, the kick
 * being confirmed and when the last page was asked for.
 */
import { GUILD_MEMBER_SEARCH_INVITED, IGuildMemberData, IMemberData } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/**
 * Who is about to be kicked or blocked, kept while the server is asked how much of their furniture
 * stands in the base room: the confirmation names that count, and only its OK sends
 * `KickMemberComposer`.
 */
export interface GroupPendingKick {
    guildId: number;
    userId: number;
    blocked: boolean;
}

type State = {
    /** 0 when the window is closed. */
    membersGroupId: number;
    /** `undefined` until the first answer. */
    members: IGuildMemberData | undefined;
    searching: boolean;
    /** What the filter box holds before the search timer fires. */
    filterText: string;
    pendingKick: GroupPendingKick | undefined;
    /** `REQUEST_PAGE_RATELIMIT` is measured from it. */
    lastSearchAt: number;
};

type Actions = {
    openGroupMembers: (groupId: number) => void;
    /** A page arrived. Also seeds the filter box. */
    setGroupMembers: (members: IGuildMemberData) => void;
    updateGroupMember: (groupId: number, member: IMemberData) => void;
    /** The page with an invitation gone from it; nothing else changes. */
    updateGroupMembersPage: (members: IGuildMemberData) => void;
    setGroupMembersSearching: (searching: boolean) => void;
    setGroupMembersFilterText: (filterText: string) => void;
    setGroupPendingKick: (pendingKick: GroupPendingKick | undefined) => void;
    setGroupMembersLastSearch: (lastSearchAt: number) => void;
    closeGroupMembers: () => void;
};

export const GroupMembersSliceInitialState: State = {
    membersGroupId: 0,
    members: undefined,
    searching: false,
    filterText: '',
    pendingKick: undefined,
    lastSearchAt: 0,
};

export type GroupMembersSlice = State & Actions;

/** A second page request is dropped for this long, in milliseconds. */
export const GROUP_MEMBER_REQUEST_PAGE_RATELIMIT = 500;

export const groupMemberPageCount = (members: IGuildMemberData): number =>
    Math.max(1, Math.ceil(members.totalEntries / Math.max(1, members.pageSize)));

export const limitGroupMemberPage = (members: IGuildMemberData, pageIndex: number): number =>
    Math.max(0, Math.min(pageIndex, Math.ceil(members.totalEntries / Math.max(1, members.pageSize)) - 1));

export const createGroupMembersSlice: StateCreator<GroupMembersSlice, [], [], GroupMembersSlice> = set => ({
    ...GroupMembersSliceInitialState,
    openGroupMembers: membersGroupId => set({ membersGroupId, searching: true }),
    setGroupMembers: members => set({ members, membersGroupId: members.groupId, searching: false, filterText: members.userNameFilter }),
    updateGroupMember: (groupId, member) => set((x) => {
        // The invited are not members, so member changes do not touch their page.
        if (!x.members || (x.members.groupId !== groupId) || (x.members.searchType === GUILD_MEMBER_SEARCH_INVITED)) return x;

        const entries = x.members.entries.some(entry => entry.userId === member.userId)
            ? x.members.entries.map(entry => ((entry.userId === member.userId) ? member : entry))
            : [ ...x.members.entries, member ];

        return { members: { ...x.members, entries } };
    }),
    updateGroupMembersPage: members => set({ members }),
    setGroupMembersSearching: searching => set({ searching }),
    setGroupMembersFilterText: filterText => set({ filterText }),
    setGroupPendingKick: pendingKick => set({ pendingKick }),
    setGroupMembersLastSearch: lastSearchAt => set({ lastSearchAt }),
    // The kick being confirmed outlives the window: leaving a group is started from the details window.
    closeGroupMembers: () => set(x => ({ ...GroupMembersSliceInitialState, pendingKick: x.pendingKick })),
});
