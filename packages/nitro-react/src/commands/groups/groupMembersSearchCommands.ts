/**
 * `GuildMembersWindowCtrl`'s paging: the page asked for by the window's controls, by its timer and by
 * what the server says changed. Build 140's invited members are not among `GuildMembershipUpdated`'s
 * and its like: their page follows the invitations instead (`removeInvitedGroupMember`), the same
 * one-second timer gathering several taken back into one request.
 */
import type { IGuildMemberData } from '@nitrodevco/nitro-packets';
import { GetGuildMembersComposer, GUILD_MEMBER_SEARCH_INVITED } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { GROUP_MEMBER_REQUEST_PAGE_RATELIMIT, groupMemberPageCount, groupStore, limitGroupMemberPage } from '#base/context/groups';

/** `GuildMembersWindowCtrl._timer`: how long typing pauses before the filter is searched for. */
const SEARCH_DELAY_MS = 1000;

/** `_timer`, and `_timer12`: whether it asks for the invited page again rather than for a typed filter. */
const search = {
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    isRefresh: false,
};

const stopTimer = () => {
    clearTimeout(search.timer);
    search.timer = undefined;
};

/**
 * `GuildMembersWindowCtrl.doSearch`: a page of the current group, with the filter box and type as
 * they stand. A second request inside `REQUEST_PAGE_RATELIMIT` is dropped, so holding the page
 * buttons down does not put one packet on the wire per press.
 */
export const searchGroupMembers = (send: Send, pageIndex: number, searchType?: number) => {
    const { members, filterText, lastSearchAt, setGroupMembersSearching, setGroupMembersLastSearch } = groupStore.getState();

    if (!members) return;

    const now = Date.now();

    if (lastSearchAt > (now - GROUP_MEMBER_REQUEST_PAGE_RATELIMIT)) return;

    stopTimer();
    setGroupMembersLastSearch(now);
    setGroupMembersSearching(true);

    send(new GetGuildMembersComposer({
        groupId: members.groupId,
        pageIndex,
        searchText: filterText,
        searchType: searchType ?? members.searchType,
    }));
};

/** `onSearchTimer`, a second from now. */
const startTimer = (send: Send, isRefresh: boolean) => {
    stopTimer();

    search.isRefresh = isRefresh;
    search.timer = setTimeout(() => {
        const { members } = groupStore.getState();

        search.timer = undefined;

        if (members) searchGroupMembers(send, search.isRefresh ? limitGroupMemberPage(members, members.pageIndex) : 0);

        search.isRefresh = false;
    }, SEARCH_DELAY_MS);
};

/** `unk_36314e`: the page asked for again soon, unless a typed filter is about to be. */
const refreshSoon = (send: Send) => {
    if ((search.timer !== undefined) && !search.isRefresh) return;

    startTimer(send, true);
};

/** `onFilterMembers`: every keystroke restarts the timer, the spinner up in the meantime. */
export const filterGroupMembers = (send: Send, filterText: string) => {
    const { setGroupMembersFilterText, setGroupMembersSearching } = groupStore.getState();

    setGroupMembersFilterText(filterText);
    setGroupMembersSearching(true);
    startTimer(send, false);
};

/**
 * `onGuildMembers`: a page arrived, which stops the timer, its filter taking the box over
 * (`populateUserNameFilter`). The invited one that came as another was about to be asked for is asked for again.
 */
export const onGroupMembers = (send: Send, members: IGuildMemberData) => {
    const { members: shown, setGroupMembers } = groupStore.getState();
    const isRefreshed = search.isRefresh && (shown?.groupId === members.groupId) && (shown.userNameFilter === members.userNameFilter);

    stopTimer();
    search.isRefresh = false;
    setGroupMembers(members);

    if (isRefreshed && (members.searchType === GUILD_MEMBER_SEARCH_INVITED)) refreshSoon(send);
};

/** `onGuildMembershipRejected` / `onMembershipRequested`: the open page again, unless it lists the invited. */
export const reloadGroupMembers = (send: Send, groupId: number) => {
    if (groupStore.getState().members?.searchType === GUILD_MEMBER_SEARCH_INVITED) return;

    reloadGroupMembersOfAnyType(send, groupId);
};

/** `onGuildMemberMgmtFailed`: the open page again, whoever it lists. */
export const reloadGroupMembersOfAnyType = (send: Send, groupId: number) => {
    const { members } = groupStore.getState();

    if (!members || (members.groupId !== groupId)) return;

    searchGroupMembers(send, members.pageIndex);
};

/** `onPreviousPage` / `onNextPage`, and the page number input, all of which clamp to the page count. */
export const stepGroupMemberPage = (send: Send, pageIndex: number) => {
    const { members } = groupStore.getState();

    if (!members) return;

    searchGroupMembers(send, limitGroupMemberPage(members, pageIndex));
};

/**
 * `unk_a8bb82`: an invitation the group took back leaves the invited page, which is asked for again
 * unless it is the last one.
 */
export const removeInvitedGroupMember = (send: Send, groupId: number, invitationId: number) => {
    const { members, updateGroupMembersPage } = groupStore.getState();

    if (!members || (members.groupId !== groupId) || (members.searchType !== GUILD_MEMBER_SEARCH_INVITED)) return;

    if (members.entries.some(entry => entry.invitationId === invitationId)) {
        const left: IGuildMemberData = {
            ...members,
            entries: members.entries.filter(entry => entry.invitationId !== invitationId),
            totalEntries: Math.max(0, members.totalEntries - 1),
        };

        updateGroupMembersPage(left);

        if ((left.pageIndex < groupMemberPageCount(left)) && (((left.pageIndex + 1) * left.pageSize) > left.totalEntries)) return;
    }

    refreshSoon(send);
};

/** `unk_a8a2f6`: another login; the invited page does not outlive it. */
export const closeInvitedGroupMembers = () => {
    const { members, closeGroupMembers } = groupStore.getState();

    search.isRefresh = false;

    if (members?.searchType !== GUILD_MEMBER_SEARCH_INVITED) return;

    stopTimer();
    closeGroupMembers();
};
