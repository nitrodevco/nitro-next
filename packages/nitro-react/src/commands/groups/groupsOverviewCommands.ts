/**
 * The groups window, the invitations to groups and inviting others - build 140's
 * `UnknownComponent_d092c5`, reached by `groups/...` links.
 *
 * - The window lists a category (or a search in it) twenty groups a page; the pages come from
 *   `GroupsOverviewPages`, which asks for a hundred at a time. Anything that may have changed the
 *   list forgets those and asks for the page shown again (`refreshGroupsOverview`).
 * - An invitation that comes in while its room is not silenced pops up, one after another; else it is a
 *   notification that opens the list. Every answer comes back as an action result; the invitation
 *   going away comes back as an update too, whichever is first removes it.
 * - `groups/invite-friends/<id>` asks for the group first: only its owner and its admins may invite.
 */
import type { GroupInvitationActionResultMessageType, GroupInvitationModeMessageType, GroupInvitationUpdateMessageType, GroupInviteResultMessageType, GroupsOverviewMessageType, IGroupInvitation, IGroupOverviewEntry, IHabboGroupDetails } from '@nitrodevco/nitro-packets';
import { CancelGroupInvitationComposer, GetGroupInvitationModeComposer, GetGroupsOverviewComposer, GetHabboGroupDetailsComposer, GROUP_INVITATION_ACTION_CANCEL, GROUP_INVITATION_ACTION_REJECT_ALL, GROUP_INVITATION_REMOVED, GROUPS_OVERVIEW_ADMIN, GROUPS_OVERVIEW_INVITATIONS, InviteFriendToGroupComposer, InviteRoomUserToGroupComposer, RejectAllGroupInvitationsComposer, RespondGroupInvitationComposer, SetGroupInvitationModeComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import type { GroupInvitationPopup } from '#base/context/groups';
import { GROUP_INVITATION_FRAME_ID, GROUP_INVITATION_SETTINGS_FRAME_ID, GROUP_INVITE_FRIENDS_FRAME_ID, GROUP_INVITE_NONE, GROUP_INVITE_SENDING, GROUP_INVITE_SENT, groupInviteKey, GROUPS_OVERVIEW_FRAME_ID, GROUPS_OVERVIEW_PAGE_SIZE, groupsOverviewPageCount, GroupsOverviewPages, groupStore } from '#base/context/groups';
import { notificationStore } from '#base/context/notifications';
import { systemStore, translate as t } from '#base/context/system';

import { closeInvitedGroupMembers, removeInvitedGroupMember } from './groupMembersSearchCommands';

/** How long typing pauses before the search is made. */
const SEARCH_DELAY_MS = 300;
/** The search box's `max_chars`, which the search is cut to as well. */
export const GROUPS_OVERVIEW_SEARCH_MAX_LENGTH = 30;

/** `groups.result.<n>`: only a group's owner and admins may invite. */
const RESULT_NOT_ALLOWED = 3;
/** `InviteResult`: the user had been invited before, which is as good. */
const INVITE_RESULT_ALREADY_INVITED = 12;
/** `groups.settings.mode.<n>` runs to this. */
const LAST_INVITATION_MODE = 2;

/** Where a notification about invitations leads. */
const INVITATIONS_LINK = 'groups/invites';

/** The controller's fields no window shows. */
const createSession = () => ({
    /** The page asked for has not come; what `loading` shows can outlive it while a search is typed. */
    waiting: false,
    /** The entries are the page shown, not what was there before it. */
    loaded: false,
    /** The list changed while its page was on the way: that page is asked for again. */
    outdated: false,
    searchTimer: undefined as ReturnType<typeof setTimeout> | undefined,
    /** Invitations that have gone, by an answer or by the server: neither counts the other's twice. */
    removedInvitationIds: new Set<number>(),
    /** The invitations the popup shows next. */
    queue: [] as GroupInvitationPopup[],
    silencedRoomIds: new Set<number>(),
    allSilenced: false,
    rejectAllDialogId: undefined as number | undefined,
    /** The group asked about for `groups/invite-friends/<id>`. */
    inviteFriendsGroupId: 0,
    /** The users invited from the room whose result has not come. */
    invitedRoomUserIds: new Set<number>(),
});

let session = createSession();
let sendFetch: Send | undefined;

const pages = new GroupsOverviewPages(request => sendFetch?.(new GetGroupsOverviewComposer(request)));

const groups = () => groupStore.getState();
const overview = () => groups().groupsOverview;

const notify = (text: string, link?: string) => notificationStore.getState().addNotification(text, 'info', undefined, link);
const notifyResult = (resultCode: number, link?: string) => notify(`\${groups.result.${resultCode}}`, link);

const raise = (frameId: string) => systemStore.getState().bringWindowToFront(frameId);

const stopSearchTimer = () => {
    clearTimeout(session.searchTimer);
    session.searchTimer = undefined;
};

/** `unk_2f9991`: an answer to the invitation, or taking it back, has been sent. */
const isInvitationSent = (invitationId: number) => groups().sentGroupInvitationIds.includes(invitationId);

/** `requestPage`: the page the window stands at. */
const requestPage = (send: Send) => {
    stopSearchTimer();

    session.waiting = true;
    session.loaded = false;
    session.outdated = false;
    sendFetch = send;

    groups().patchGroupsOverview({ loading: true });

    /** `true` when the list changed meanwhile, and the page is on its way again. */
    const askedAgain = () => {
        session.waiting = false;

        if (!session.outdated) return false;

        pages.invalidate();
        requestPage(send);

        return true;
    };

    const { category, search, pageIndex } = overview();

    pages.requestPage(category, search, pageIndex, {
        onData: (entries, shownPage, totalEntries) => {
            if (askedAgain()) return;

            session.loaded = true;
            groups().patchGroupsOverview({ loading: false, errorCode: 0, entries, listedCategory: category, pageIndex: shownPage, totalEntries, filled: overview().filled + 1 });
        },
        onError: (errorCode) => {
            if (askedAgain()) return;

            groups().patchGroupsOverview({ loading: false, errorCode, entries: [] });
        },
    });
};

/** `unk_68aa62`: the list may have changed. A window that is closed, or being searched, asks when it needs it. */
export const refreshGroupsOverview = (send: Send) => {
    if (!overview().visible || (session.searchTimer !== undefined)) {
        pages.invalidate();
        session.waiting = false;

        return;
    }

    if (session.waiting) {
        session.outdated = true;

        return;
    }

    pages.invalidate();
    requestPage(send);
};

/** `onGuildMemberships`: the user's groups changed, which only the first three categories list. */
export const refreshOwnGroupsOverview = (send: Send) => {
    if (overview().category <= GROUPS_OVERVIEW_ADMIN) refreshGroupsOverview(send);
};

export const closeGroupsOverview = () => groups().patchGroupsOverview({ visible: false });

/** `unk_3e632d`: a category picked. */
export const selectGroupsOverviewCategory = (send: Send, category: number) => {
    if (category === overview().category) return;

    groups().patchGroupsOverview({ category, pageIndex: 0, search: '', searchText: '' });
    requestPage(send);
};

/** `unk_850268`: what is typed is searched for, by the timer or by Enter. */
export const submitGroupsOverviewSearch = (send: Send) => {
    groups().patchGroupsOverview({ pageIndex: 0 });
    requestPage(send);
};

/** `unk_daebe0`: the search box was typed in. */
export const searchGroupsOverview = (send: Send, text: string) => {
    pages.invalidate();
    session.loaded = false;
    session.waiting = false;

    groups().patchGroupsOverview({ searchText: text, search: text.trim().slice(0, GROUPS_OVERVIEW_SEARCH_MAX_LENGTH), loading: true });

    stopSearchTimer();
    session.searchTimer = setTimeout(() => submitGroupsOverviewSearch(send), SEARCH_DELAY_MS);
};

/** `unk_9e028d`: the page before or after. */
export const stepGroupsOverviewPage = (send: Send, step: number) => {
    const { pageIndex, totalEntries } = overview();
    const target = Math.max(0, Math.min(groupsOverviewPageCount(totalEntries) - 1, pageIndex + step));

    if (session.waiting || (target === pageIndex)) return;

    groups().patchGroupsOverview({ pageIndex: target });
    requestPage(send);
};

const setInvitationCount = (groupInvitationCount: number) => {
    if (groups().groupInvitationCount !== groupInvitationCount) groups().patchGroupInvitations({ groupInvitationCount });
};

/** `unk_90139c`: how many invitations wait. */
export const onGroupInvitationCount = (count: number) => setInvitationCount(count);

export const onGroupsOverview = (data: GroupsOverviewMessageType) => pages.onResult(data);

/** `unk_b97510`: the next invitation pops up, once the one before it is gone. */
const showNextInvitation = () => {
    while (!groups().groupInvitationPopup) {
        const next = session.queue.shift();

        if (!next) return;

        if (session.allSilenced || session.silencedRoomIds.has(next.roomId)) {
            notify('${groups.invitation.notification}', INVITATIONS_LINK);

            continue;
        }

        groups().patchGroupInvitations({ groupInvitationPopup: next, groupInvitationPopupError: 0 });
        raise(GROUP_INVITATION_FRAME_ID);
    }
};

/** `unk_6132e4`: the popup's "later" and its close button. The invitation stays in the list. */
export const postponeGroupInvitation = () => {
    groups().patchGroupInvitations({ groupInvitationPopup: undefined });
    showNextInvitation();
};

/** `unk_fe6162` / `unk_8fae1e`: the popup's checkbox with its scope - this room's invitations, or all of them, only as notifications. */
export const silenceGroupInvitations = (room: boolean, all: boolean) => {
    const popup = groups().groupInvitationPopup;

    if (popup) {
        if (room) session.silencedRoomIds.add(popup.roomId);
        else session.silencedRoomIds.delete(popup.roomId);
    }

    session.allSilenced = all;
};

/** `unk_5d0959`: an invitation that came in, at the top of the invitations shown. */
const addInvitation = (send: Send, invitationId: number, { group, inviterId, inviterName }: IGroupInvitation) => {
    const { category, visible, search, pageIndex, entries, totalEntries } = overview();

    if (category !== GROUPS_OVERVIEW_INVITATIONS) return;

    if (!visible) {
        pages.invalidate();
        session.waiting = false;

        return;
    }

    if (!group.name.toLowerCase().includes(search.toLowerCase())) return;

    if (!session.loaded || (pageIndex !== 0)) {
        refreshGroupsOverview(send);

        return;
    }

    pages.invalidate();

    if (entries.some(entry => entry.invitationId === invitationId)) return;

    const added: IGroupOverviewEntry = { ...group, invitationId, inviterId, inviterName, score: 0, creationDate: '' };

    groups().patchGroupsOverview({ entries: [ added, ...entries ].slice(0, GROUPS_OVERVIEW_PAGE_SIZE), totalEntries: totalEntries + 1 });
};

/** `unk_a0f8be`: an invitation is gone, from the popup, the ones behind it and the list. */
const removeInvitation = (send: Send, invitationId: number) => {
    if (session.removedInvitationIds.has(invitationId)) return;

    session.removedInvitationIds.add(invitationId);
    session.queue = session.queue.filter(queued => queued.invitationId !== invitationId);

    if (groups().groupInvitationPopup?.invitationId === invitationId) postponeGroupInvitation();

    const { category, search, pageIndex, entries, totalEntries } = overview();

    if (category !== GROUPS_OVERVIEW_INVITATIONS) return;

    if (!session.loaded) {
        refreshGroupsOverview(send);

        return;
    }

    pages.invalidate();

    if (entries.some(entry => entry.invitationId === invitationId)) {
        const left = Math.max(0, totalEntries - 1);
        const lastPage = groupsOverviewPageCount(left) - 1;

        groups().patchGroupsOverview({ entries: entries.filter(entry => entry.invitationId !== invitationId), totalEntries: left, pageIndex: Math.min(pageIndex, lastPage) });

        // The page before, when that was the last one of its page; or one moves up from the page after.
        if ((pageIndex > lastPage) || (((pageIndex + 1) * GROUPS_OVERVIEW_PAGE_SIZE) <= left)) refreshGroupsOverview(send);

        return;
    }

    if (!search.length && (pageIndex === 0)) groups().patchGroupsOverview({ totalEntries: groups().groupInvitationCount });
    else refreshGroupsOverview(send);
};

/** `unk_3be066`: an invitation came in, or went away. */
export const onGroupInvitationUpdate = (send: Send, { changeType, invitationId, pendingCount, invitation }: GroupInvitationUpdateMessageType) => {
    setInvitationCount(pendingCount);

    if (changeType === GROUP_INVITATION_REMOVED) {
        removeInvitation(send, invitationId);

        return;
    }

    const isKnown = (groups().groupInvitationPopup?.invitationId === invitationId) || session.queue.some(queued => queued.invitationId === invitationId);

    if (isKnown || !invitation) return;

    addInvitation(send, invitationId, invitation);

    const { roomId, group } = invitation;

    if ((roomId === 0) || session.allSilenced || session.silencedRoomIds.has(roomId)) {
        notify('${groups.invitation.notification}', INVITATIONS_LINK);

        return;
    }

    session.queue.push({ invitationId, roomId, group });
    showNextInvitation();
};

const markInvitationSent = (invitationId: number) => groups().patchGroupInvitations({ sentGroupInvitationIds: [ ...groups().sentGroupInvitationIds, invitationId ] });

/** `respond`: an invitation accepted or rejected, in the list or the popup. */
export const respondGroupInvitation = (send: Send, invitationId: number, accept: boolean) => {
    if (groups().isRejectingAllGroupInvitations || isInvitationSent(invitationId)) return;

    markInvitationSent(invitationId);
    send(new RespondGroupInvitationComposer({ invitationId, response: accept ? 0 : 1 }));
};

/** `cancel`: the group takes an invitation back, from its members window. */
export const cancelGroupInvitation = (send: Send, groupId: number, invitationId: number) => {
    if (isInvitationSent(invitationId)) return;

    markInvitationSent(invitationId);
    send(new CancelGroupInvitationComposer({ groupId, invitationId }));
};

/** `unk_525709`: every invitation rejected, once confirmed. */
export const rejectAllGroupInvitations = (send: Send) => {
    const mayReject = () => (groups().groupInvitationCount > 0) && !groups().isRejectingAllGroupInvitations;

    if (!mayReject() || (session.rejectAllDialogId !== undefined)) return;

    session.rejectAllDialogId = systemStore.getState().showConfirm(
        t('groups.invitation.reject_all.title'),
        t('groups.invitation.reject_all.confirm'),
        () => {
            if (!mayReject()) return;

            groups().patchGroupInvitations({ isRejectingAllGroupInvitations: true });
            send(new RejectAllGroupInvitationsComposer());
        },
        { onClose: () => { session.rejectAllDialogId = undefined; } },
    );
};

/** `unk_b2d3a4`: what became of an answer, of taking an invitation back or of rejecting them all. */
export const onGroupInvitationActionResult = (send: Send, data: GroupInvitationActionResultMessageType) => {
    const { invitationId, groupId, action, resultCode, stillPending, pendingCount, group } = data;

    if (action === GROUP_INVITATION_ACTION_REJECT_ALL) {
        groups().patchGroupInvitations({ isRejectingAllGroupInvitations: false });

        if (pendingCount !== null) setInvitationCount(pendingCount);

        if (resultCode !== 0) {
            notifyResult(resultCode);

            return;
        }

        session.queue = [];
        groups().patchGroupInvitations({ groupInvitationPopup: undefined });

        if (overview().category === GROUPS_OVERVIEW_INVITATIONS) {
            groups().patchGroupsOverview({ pageIndex: 0 });
            refreshGroupsOverview(send);
        }

        notify('${groups.invitation.reject_all.done}');

        return;
    }

    groups().patchGroupInvitations({ sentGroupInvitationIds: groups().sentGroupInvitationIds.filter(id => id !== invitationId) });

    if (pendingCount !== null) setInvitationCount(pendingCount);

    if (!stillPending) {
        if (action === GROUP_INVITATION_ACTION_CANCEL) removeInvitedGroupMember(send, groupId, invitationId);
        else removeInvitation(send, invitationId);
    }

    if (group) {
        const { entries } = overview();
        const row = entries.findIndex(entry => entry.groupId === group.groupId);

        if (row >= 0) groups().patchGroupsOverview({ entries: entries.map((entry, index) => ((index === row) ? { ...entry, ...group } : entry)) });
    }

    if (resultCode === 0) return;

    if (groups().groupInvitationPopup?.invitationId === invitationId) groups().patchGroupInvitations({ groupInvitationPopupError: resultCode });
    else notifyResult(resultCode, INVITATIONS_LINK);
};

/** `unk_2ac15d`: the window for who may invite the user, which asks for it each time it opens. */
export const openGroupInvitationSettings = (send: Send) => {
    groups().patchGroupInvitations({ groupInvitationSettingsVisible: true });
    raise(GROUP_INVITATION_SETTINGS_FRAME_ID);

    if (groups().isGroupInvitationModeLoading) return;

    groups().patchGroupInvitations({ isGroupInvitationModeLoading: true });
    send(new GetGroupInvitationModeComposer());
};

export const closeGroupInvitationSettings = () => groups().patchGroupInvitations({ groupInvitationSettingsVisible: false });

/** `unk_aeb4ff`: another mode picked; the answer says whether it stands. */
export const setGroupInvitationMode = (send: Send, mode: number) => {
    const { groupInvitationMode, isGroupInvitationModeLoading } = groups();

    if (isGroupInvitationModeLoading || (groupInvitationMode < 0) || (mode === groupInvitationMode) || (mode < 0) || (mode > LAST_INVITATION_MODE)) return;

    groups().patchGroupInvitations({ isGroupInvitationModeLoading: true });
    send(new SetGroupInvitationModeComposer({ mode }));
};

/** `unk_898ef7`. */
export const onGroupInvitationMode = ({ resultCode, mode }: GroupInvitationModeMessageType) => {
    groups().patchGroupInvitations({ isGroupInvitationModeLoading: false, ...((resultCode === 0) ? { groupInvitationMode: mode } : {}) });

    if (resultCode !== 0) notifyResult(resultCode);
};

/** `_manager2`: the friends window for a group; the friends already invited to it may be invited again. */
export const openGroupInviteFriends = (groupId: number, groupName: string) => {
    const { groupInviteStates, groupInviteFriends, patchGroupInvitations } = groups();

    patchGroupInvitations({
        groupInviteStates: Object.fromEntries(Object.entries(groupInviteStates).filter(([ key, state ]) => !key.startsWith(`${groupId}:`) || (state !== GROUP_INVITE_SENT))),
        groupInviteFriends: { groupId, groupName, opened: (groupInviteFriends?.opened ?? 0) + 1 },
    });
    raise(GROUP_INVITE_FRIENDS_FRAME_ID);
};

export const closeGroupInviteFriends = () => groups().patchGroupInvitations({ groupInviteFriends: undefined });

/** `unk_46c47c`: the group `groups/invite-friends/<id>` asked about. */
export const onGroupInviteFriendsDetails = (details: IHabboGroupDetails) => {
    if (!session.inviteFriendsGroupId || (details.groupId !== session.inviteFriendsGroupId)) return;

    session.inviteFriendsGroupId = 0;

    if (details.isOwner || details.isAdmin) openGroupInviteFriends(details.groupId, details.groupName);
    else notifyResult(RESULT_NOT_ALLOWED);
};

/** `unk_3c59a4`: a friend's invite button. */
export const inviteFriendToGroup = (send: Send, groupId: number, userId: number) => {
    const { groupInviteStates, patchGroupInvitations } = groups();
    const key = groupInviteKey(groupId, userId);

    if ((groupInviteStates[key] ?? GROUP_INVITE_NONE) !== GROUP_INVITE_NONE) return;

    patchGroupInvitations({ groupInviteStates: { ...groupInviteStates, [key]: GROUP_INVITE_SENDING } });
    send(new InviteFriendToGroupComposer({ groupId, userId }));
};

/** `unk_7bc3c1`: someone in the room invited to the room's group. */
const inviteRoomUserToGroup = (send: Send, userId: number) => {
    if ((userId <= 0) || session.invitedRoomUserIds.has(userId)) return;

    session.invitedRoomUserIds.add(userId);
    send(new InviteRoomUserToGroupComposer({ userId }));
};

/** `unk_97d2a5`: what became of inviting a friend, or someone in the room. */
export const onGroupInviteResult = ({ groupId, userId, resultCode }: GroupInviteResultMessageType) => {
    session.invitedRoomUserIds.delete(userId);

    const { groupInviteStates, patchGroupInvitations } = groups();
    const key = groupInviteKey(groupId, userId);

    if (groupInviteStates[key] === GROUP_INVITE_SENDING) {
        const isInvited = (resultCode === 0) || (resultCode === INVITE_RESULT_ALREADY_INVITED);

        patchGroupInvitations({ groupInviteStates: { ...groupInviteStates, [key]: isInvited ? GROUP_INVITE_SENT : GROUP_INVITE_NONE } });
    }

    notify((resultCode === 0) ? '${groups.invite_friends.success}' : `\${groups.invite_friends.result.${resultCode}}`);
};

/**
 * `linkReceived`: `groups/open` and `groups/invites` open the window - on the invitations when the
 * link says so or any wait - `groups/invite-friends/<group>` the friends to invite to a group, and
 * `groups/invite-room/<user>` invites someone in the room.
 */
export const openGroupsLink = (send: Send, parts: readonly string[]) => {
    const [ , action, argument ] = parts;

    if ((action === 'invite-room') && (argument !== undefined)) {
        inviteRoomUserToGroup(send, Number(argument) | 0);

        return;
    }

    if ((action === 'invite-friends') && (argument !== undefined)) {
        session.inviteFriendsGroupId = Number(argument) | 0;

        if (session.inviteFriendsGroupId > 0) send(new GetHabboGroupDetailsComposer({ groupId: session.inviteFriendsGroupId, openDetails: false }));

        return;
    }

    if ((action !== 'open') && (action !== 'invites')) return;

    const onInvitations = (action === 'invites') || (groups().groupInvitationCount > 0);

    groups().patchGroupsOverview({ visible: true, searchText: overview().search, ...(onInvitations ? { category: GROUPS_OVERVIEW_INVITATIONS, pageIndex: 0, search: '', searchText: '' } : {}) });
    raise(GROUPS_OVERVIEW_FRAME_ID);
    requestPage(send);
};

/** `onAuthenticated`: nothing of the user logged in before is left. */
export const resetGroupsOverview = () => {
    if (session.rejectAllDialogId !== undefined) systemStore.getState().closeDialog(session.rejectAllDialogId);

    stopSearchTimer();
    pages.invalidate();
    session = createSession();
    groups().resetGroupsOverview();
    closeInvitedGroupMembers();
};
