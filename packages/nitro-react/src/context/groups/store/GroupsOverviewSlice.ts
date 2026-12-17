/**
 * The groups window and everything invited through it - what build 140's `UnknownComponent_d092c5`
 * and its four windows show: the list (`UnknownClass_e0e4f6`), the invitation popup
 * (`UnknownClass_aa2927`), who may invite the user (`UnknownClass_c3b632`) and the friends a group's
 * owner invites (`UnknownClass_cc4d70`). What each of them does is in `groupsOverviewCommands`.
 */
import type { IGroupOverview, IGroupOverviewEntry } from '@nitrodevco/nitro-packets';
import { GROUPS_OVERVIEW_TRENDING } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** The frames the windows stack by: each comes to the front when it is opened again. */
export const GROUPS_OVERVIEW_FRAME_ID = 'groups_overview';
export const GROUP_INVITATION_FRAME_ID = 'group_invitation';
export const GROUP_INVITATION_SETTINGS_FRAME_ID = 'group_invitation_settings';
export const GROUP_INVITE_FRIENDS_FRAME_ID = 'group_invite_friends';

/** How far inviting a friend is: not asked, asked, or answered - then, or before, invited. */
export const GROUP_INVITE_NONE = 0;
export const GROUP_INVITE_SENDING = 1;
export const GROUP_INVITE_SENT = 2;

/** Build 140's `UnknownClass_7da754`: an invitation the popup shows, or will. */
export interface GroupInvitationPopup {
    invitationId: number;
    /** The room it came from, which "do not show again in this room" is kept by. */
    roomId: number;
    group: IGroupOverview;
}

/** The groups window itself. */
export interface GroupsOverview {
    visible: boolean;
    /** One of `GROUPS_OVERVIEW_*`. */
    category: number;
    /** What is searched for: what the search box holds, trimmed. */
    search: string;
    searchText: string;
    pageIndex: number;
    entries: readonly IGroupOverviewEntry[];
    totalEntries: number;
    /** The list is disabled under its "loading" text. */
    loading: boolean;
    /** Why the page could not be had (`groups.result.<n>`); 0 when it could. */
    errorCode: number;
    /** The category the entries are of: those shown until the category picked has come. */
    listedCategory: number;
    /** Another page was filled in, which takes the list back to its top. */
    filled: number;
}

type State = {
    groupsOverview: GroupsOverview;
    /** Invitations waiting for an answer: the me menu's count and the window's badge. */
    groupInvitationCount: number;
    /** The invitations an answer, or taking them back, has been sent for. */
    sentGroupInvitationIds: readonly number[];
    isRejectingAllGroupInvitations: boolean;
    groupInvitationPopup: GroupInvitationPopup | undefined;
    /** Why the popup's invitation could not be answered; 0 while nothing is wrong. */
    groupInvitationPopupError: number;
    groupInvitationSettingsVisible: boolean;
    /** Who may invite the user (`groups.settings.mode.<n>`); -1 until the server says. */
    groupInvitationMode: number;
    isGroupInvitationModeLoading: boolean;
    /** The group friends are being invited to; `opened` counts each time the window is. */
    groupInviteFriends: { groupId: number; groupName: string; opened: number } | undefined;
    /** `GROUP_INVITE_*` by `groupInviteKey`. */
    groupInviteStates: Readonly<Record<string, number>>;
};

type Actions = {
    patchGroupsOverview: (changes: Partial<GroupsOverview>) => void;
    /** The rest of the slice, as `groupsOverviewCommands` moves it on. */
    patchGroupInvitations: (changes: Partial<Omit<State, 'groupsOverview'>>) => void;
    /** Another user is logged in. The mode stays, as the window's own does: opening it asks again. */
    resetGroupsOverview: () => void;
};

export const groupInviteKey = (groupId: number, userId: number) => `${groupId}:${userId}`;

export const GroupsOverviewSliceInitialState: State = {
    groupsOverview: { visible: false, category: GROUPS_OVERVIEW_TRENDING, search: '', searchText: '', pageIndex: 0, entries: [], totalEntries: 0, loading: false, errorCode: 0, listedCategory: GROUPS_OVERVIEW_TRENDING, filled: 0 },
    groupInvitationCount: 0,
    sentGroupInvitationIds: [],
    isRejectingAllGroupInvitations: false,
    groupInvitationPopup: undefined,
    groupInvitationPopupError: 0,
    groupInvitationSettingsVisible: false,
    groupInvitationMode: -1,
    isGroupInvitationModeLoading: false,
    groupInviteFriends: undefined,
    groupInviteStates: {},
};

export type GroupsOverviewSlice = State & Actions;

export const createGroupsOverviewSlice: StateCreator<GroupsOverviewSlice, [], [], GroupsOverviewSlice> = set => ({
    ...GroupsOverviewSliceInitialState,
    patchGroupsOverview: changes => set(x => ({ groupsOverview: { ...x.groupsOverview, ...changes } })),
    patchGroupInvitations: changes => set(changes),
    resetGroupsOverview: () => set(x => ({ ...GroupsOverviewSliceInitialState, groupInvitationMode: x.groupInvitationMode })),
});
