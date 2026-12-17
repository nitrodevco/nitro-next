/**
 * Mounts the members window - Flash's `GuildMembersWindowCtrl`. The window is on screen exactly
 * while a page of members is loaded, which is how the controller works: `onMembersClick` asks and
 * `onGuildMembers` shows.
 */
import { applyGroupMemberAction, blockGroupMember, filterGroupMembers, openProfile, removeGroupMember, searchGroupMembers, stepGroupMemberPage } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useGroupActions, useGroupStore } from '#base/context/groups';
import { useConfigBoolean } from '#base/context/system';
import { useOwnUserId } from '#base/context/user';
import { GroupMembersView } from '#base/views/groups/GroupMembersView';

export const GroupMembersComponent = () => {
    const members = useGroupStore(x => x.members);
    const filterText = useGroupStore(x => x.filterText);
    const searching = useGroupStore(x => x.searching);
    const sentInvitationIds = useGroupStore(x => x.sentGroupInvitationIds);
    const blockingEnabled = useConfigBoolean('group.blocking.enabled');
    const ownUserId = useOwnUserId();
    const { closeGroupMembers } = useGroupActions();
    const { send } = useWebSocketContext();

    if (!members) return null;

    return (
        <GroupMembersView
            members={members}
            filterText={filterText}
            searching={searching}
            ownUserId={ownUserId}
            blockingEnabled={blockingEnabled}
            sentInvitationIds={sentInvitationIds}
            onClose={closeGroupMembers}
            onFilterTextChange={text => filterGroupMembers(send, text)}
            onSearchType={searchType => searchGroupMembers(send, 0, searchType)}
            onPage={pageIndex => stepGroupMemberPage(send, pageIndex)}
            onProfile={member => openProfile(send, member.userId)}
            onAction={member => applyGroupMemberAction(send, member)}
            onRemove={member => removeGroupMember(send, member)}
            onBlock={member => blockGroupMember(send, member)}
        />
    );
};
