/**
 * The group details window - `DetailsWindowCtrl`: `group_info_window`, centred, which since build 140
 * holds the details itself (`UnknownClass_20397b`) rather than the profile's `group`.
 * `GroupDetailsCtrl.onGroupDetails`:
 *
 * - the badge, the name, the type in words with the decorate icon behind it when members may
 *   decorate, the creation date and the owner, whose name opens their profile;
 * - the description, when there is one; the way to the base room, where there is a room, and beside it
 *   inviting friends for a guild's owner and admins, joining or requesting to - disabled from its
 *   click until the next answer or the join failing - or that the group is closed;
 * - the cards: the members, and the forum, disabled for a group without one; the requests waiting;
 * - what the viewer is to the group, with the icon for it; leave, and delete (`group.deletion.enabled`,
 *   and the owner or a moderator on anyone's group); managing is the cogwheel in the header, the owner's.
 *
 * The frame then fits what is shown (`resizeToFitContent`).
 */
import { GUILD_MEMBER_SEARCH_MEMBERS, GUILD_MEMBER_SEARCH_PENDING, GUILD_MEMBERSHIP_MEMBER, GUILD_MEMBERSHIP_NONE, GUILD_MEMBERSHIP_REQUESTED, GUILD_TYPE_PRIVATE, IHabboGroupDetails, isGuildJoiningAllowed, isGuildLeaveAllowed, isGuildMembershipRequestAllowed } from '@nitrodevco/nitro-packets';

import { canDeleteAnyGroup, deleteGroup, goToGroupBaseRoom, joinGroup, leaveGroup, openGroupForum, openGroupInviteFriends, openGroupManagement, openGroupOwnerProfile, toggleGroupMembers } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useGroupActions, useGroupStore } from '#base/context/groups';
import { useConfigBoolean, useGroupBadgeImageUrl, useTranslation } from '#base/context/system';
import { TemplateWindow, useTemplateFrame } from '#base/theme';

export interface GroupInfoViewProps {
    groupId: number;
    onClose: () => void;
}

/** What the viewer is to the group, and its icon. */
const roleOf = ({ isOwner, isAdmin, status }: IHabboGroupDetails): { icon: string; caption: string } => {
    if (isOwner) return { icon: 'habbo-window-manager-com-newnavigator_icon_group_owner', caption: '${groups.detail.role.owner}' };

    if (isAdmin) return { icon: 'habbo-window-manager-com-newnavigator_icon_group_admin', caption: '${groups.detail.role.admin}' };

    const icon = 'habbo-window-manager-com-group_groups_small_icon';

    if (Number(status) === GUILD_MEMBERSHIP_MEMBER) return { icon, caption: '${groups.detail.role.member}' };

    if (Number(status) === GUILD_MEMBERSHIP_REQUESTED) return { icon, caption: '${group.membershippending}' };

    return { icon, caption: '${groups.detail.not_member}' };
};

export const GroupInfoView = ({ groupId, onClose }: GroupInfoViewProps) => {
    const frame = useTemplateFrame({ id: 'group_info_window', centered: true, rememberPosition: false, onClose });
    const details = useGroupStore(x => x.detailsById[groupId]);
    const joinSent = useGroupStore(x => x.infoJoinSent);
    const groupDeletionEnabled = useConfigBoolean('group.deletion.enabled');
    const { setGroupInfoJoinSent } = useGroupActions();
    const { send } = useWebSocketContext();
    const groupBadgeUrl = useGroupBadgeImageUrl();
    const t = useTranslation();

    if (!details) return null;

    const { isGuild, isOwner, isAdmin, ownerName, description, pendingMemberCount } = details;
    const isClosed = (Number(details.status) === GUILD_MEMBERSHIP_NONE) && (Number(details.type) === GUILD_TYPE_PRIVATE);
    const role = roleOf(details);

    const join = () => {
        setGroupInfoJoinSent(true);
        joinGroup(send, groupId);
    };

    return (
        <TemplateWindow
            id="habbo-groups-com/group_info_window"
            frame={frame}
            arrange={({ root }) => root()?.resizeToFitContent()}
            bindings={{
                group_logo: { asset: details.badgeCode ? groupBadgeUrl(details.badgeCode) : undefined },
                group_name: { caption: details.groupName },
                group_type: { caption: `\${groups.detail.type.${details.type}}` },
                group_decorate_icon_region: { visible: details.membersCanDecorate },
                created_txt: { caption: t('groups.detail.created', '', { date: details.creationDate }) },
                owner_profile_region: { visible: ownerName.length > 0, tooltip: ownerName, onPointerTap: () => openGroupOwnerProfile(send, ownerName) },
                // Built empty: the region round it grows with the name (`reflect_*_resize_to_parent`).
                owner_name: { caption: ownerName, setCaptionAfterBuild: true },
                manage_guild_region: { visible: isGuild && isOwner, onPointerTap: () => openGroupManagement(send, groupId) },

                group_description: { visible: description.length > 0, caption: description },
                group_room_link_region: { visible: details.roomId > -1, onPointerTap: () => goToGroupBaseRoom(send, groupId, details.roomId) },
                invite_friends_link_region: { visible: isGuild && (isOwner || isAdmin), onPointerTap: () => openGroupInviteFriends(groupId, details.groupName) },
                join_button: { visible: isGuildJoiningAllowed(details), disableSection: joinSent, onPointerTap: join },
                request_membership_button: { visible: isGuildMembershipRequestAllowed(details), disableSection: joinSent, onPointerTap: join },
                closed_group_button: { visible: isClosed, disableSection: true },

                members_region: { onPointerTap: () => toggleGroupMembers(send, groupId, GUILD_MEMBER_SEARCH_MEMBERS) },
                members_region_detail: { caption: t('groups.members', '', { count: String(details.totalMembers) }) },
                show_forum_link_region: { disableSection: !details.hasBoard, onPointerTap: () => details.hasBoard && openGroupForum(send, groupId) },
                pending_members_region: { visible: pendingMemberCount > 0, onPointerTap: () => toggleGroupMembers(send, groupId, GUILD_MEMBER_SEARCH_PENDING) },
                pending_members_txt: { caption: t('groups.detail.pending', '', { count: String(pendingMemberCount) }) },

                role_icon: { asset: role.icon },
                membership_role: { caption: role.caption },
                leave_button: { visible: isGuildLeaveAllowed(details), onPointerTap: () => leaveGroup(send, groupId) },
                // `onDeleteGuild`'s gate: `group.deletion.enabled`, and the owner or a moderator on anyone's group.
                delete_guild_region: { visible: isGuild && groupDeletionEnabled && (isOwner || canDeleteAnyGroup()), onPointerTap: () => deleteGroup(send, groupId) },
            }}
        />
    );
};
