/**
 * Mounts the groups window - build 140's `UnknownClass_e0e4f6`, which a `groups/open` or
 * `groups/invites` link shows. What its controls do is in `groupsOverviewCommands`.
 */
import { closeGroupsOverview, createGroupFromOverview, openClientLink, openGroupInfo, openGroupInvitationSettings, rejectAllGroupInvitations, respondGroupInvitation, searchGroupsOverview, selectGroupsOverviewCategory, stepGroupsOverviewPage, submitGroupsOverviewSearch } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useGroupStore } from '#base/context/groups';
import { GroupsOverviewView } from '#base/views/groups/GroupsOverviewView';

export const GroupsOverviewComponent = () => {
    const overview = useGroupStore(x => x.groupsOverview);
    const invitationCount = useGroupStore(x => x.groupInvitationCount);
    const sentInvitationIds = useGroupStore(x => x.sentGroupInvitationIds);
    const isRejectingAll = useGroupStore(x => x.isRejectingAllGroupInvitations);
    const { send } = useWebSocketContext();

    if (!overview.visible) return null;

    return (
        <GroupsOverviewView
            overview={overview}
            invitationCount={invitationCount}
            sentInvitationIds={sentInvitationIds}
            isRejectingAll={isRejectingAll}
            onClose={closeGroupsOverview}
            onSettings={() => openGroupInvitationSettings(send)}
            onCreate={() => createGroupFromOverview(send)}
            onRejectAll={() => rejectAllGroupInvitations(send)}
            onCategory={category => selectGroupsOverviewCategory(send, category)}
            onSearch={text => searchGroupsOverview(send, text)}
            onSearchSubmit={() => submitGroupsOverviewSearch(send)}
            onStepPage={step => stepGroupsOverviewPage(send, step)}
            onOpenGroup={groupId => openGroupInfo(send, groupId)}
            onHomeRoom={roomId => openClientLink(send, `navigator/goto/${roomId}`)}
            onRespond={(invitationId, accept) => respondGroupInvitation(send, invitationId, accept)}
        />
    );
};
