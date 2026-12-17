/**
 * Build 140's `UnknownComponent_d092c5.initComponent`: the groups window's and the invitations'
 * packets, and the ones that mean the list may have changed. Handlers are registered once
 * authentication is through, which is where the controller starts over (`onAuthenticated`).
 */
import { GroupDetailsChangedMessage, GroupInvitationActionResultMessage, GroupInvitationCountMessage, GroupInvitationModeMessage, GroupInvitationUpdateMessage, GroupInviteResultMessage, GroupsOverviewMessage, GuildMembershipRejectedMessage, GuildMembershipsMessage, GuildMembershipUpdatedMessage, HabboGroupDeactivatedMessage, HabboGroupDetailsMessage } from '@nitrodevco/nitro-packets';

import { onGroupInvitationActionResult, onGroupInvitationCount, onGroupInvitationMode, onGroupInvitationUpdate, onGroupInviteFriendsDetails, onGroupInviteResult, onGroupsOverview, refreshGroupsOverview, refreshOwnGroupsOverview, resetGroupsOverview } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { userStore } from '#base/context/user';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerGroupsOverviewHandlers = ({ send, subscribe }: WebSocketConnection) => {
    resetGroupsOverview();

    const refreshForOwn = (userId: number) => {
        if (userId === userStore.getState().userId) refreshGroupsOverview(send);
    };

    return subscribeAll(subscribe, [
        on(GroupsOverviewMessage, data => onGroupsOverview(data)),
        on(GroupInvitationActionResultMessage, data => onGroupInvitationActionResult(send, data)),
        on(GroupInvitationUpdateMessage, data => onGroupInvitationUpdate(send, data)),
        on(GroupInvitationCountMessage, data => onGroupInvitationCount(data.pendingCount)),
        on(GroupInvitationModeMessage, data => onGroupInvitationMode(data)),
        on(GroupInviteResultMessage, data => onGroupInviteResult(data)),
        on(HabboGroupDetailsMessage, data => onGroupInviteFriendsDetails(data.data)),

        on(GuildMembershipsMessage, () => refreshOwnGroupsOverview(send)),
        on(GuildMembershipUpdatedMessage, data => refreshForOwn(data.member.userId)),
        on(GuildMembershipRejectedMessage, data => refreshForOwn(data.userId)),
        on(GroupDetailsChangedMessage, () => refreshGroupsOverview(send)),
        on(HabboGroupDeactivatedMessage, () => refreshGroupsOverview(send)),
    ]);
};
