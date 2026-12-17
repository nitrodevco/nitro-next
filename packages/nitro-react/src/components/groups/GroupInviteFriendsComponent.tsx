/** Mounts the friends to invite to a group - build 140's `UnknownClass_cc4d70`. Each opening starts over. */
import { closeGroupInviteFriends, inviteFriendToGroup, openProfile } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useGroupStore } from '#base/context/groups';
import { useUserStore } from '#base/context/user';
import { GroupInviteFriendsView } from '#base/views/groups/GroupInviteFriendsView';

export const GroupInviteFriendsComponent = () => {
    const target = useGroupStore(x => x.groupInviteFriends);
    const inviteStates = useGroupStore(x => x.groupInviteStates);
    const friends = useUserStore(x => x.friends);
    const { send } = useWebSocketContext();

    if (!target) return null;

    return (
        <GroupInviteFriendsView
            key={target.opened}
            groupId={target.groupId}
            groupName={target.groupName}
            friends={friends}
            inviteStates={inviteStates}
            onClose={closeGroupInviteFriends}
            onProfile={userId => openProfile(send, userId)}
            onInvite={userId => inviteFriendToGroup(send, target.groupId, userId)}
        />
    );
};
