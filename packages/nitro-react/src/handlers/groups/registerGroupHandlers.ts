/**
 * The group packets (`HabboGroupsManager`) and where each answer goes. One listener fans an answer
 * out to every window concerned, so the infostand's group name and the group window read the same
 * record.
 *
 * The extended profile's packets are handled by `registerProfileHandlers`; the badges and
 * relationships are also read by `registerRoomInfostandHandlers` for the avatar menu. Flash also
 * listens to `ScrSendUserInfoMessage` and `UserObjectMessage` here; `userStore` covers both.
 */
import {
    CloseConnectionMessage,
    FlatCreatedMessage,
    GetGuestRoomResultMessage,
    GroupDetailsChangedMessage,
    GroupMembershipRequestedMessage,
    GuildCreatedMessage,
    GuildCreationInfoMessage,
    GuildEditFailedMessage,
    GuildEditInfoMessage,
    GuildEditorDataMessage,
    GuildMemberFurniCountInHQMessage,
    GuildMemberMgmtFailedMessage,
    GuildMembershipRejectedMessage,
    GuildMembershipUpdatedMessage,
    GuildMembersMessage,
    HabboGroupDeactivatedMessage,
    HabboGroupDetailsMessage,
    HabboGroupJoinFailedMessage,
    RoomEntryInfoMessage,
} from '@nitrodevco/nitro-packets';

import { confirmGroupMemberKick, forwardToRoom, onGroupMembers, reloadGroupMembers, reloadGroupMembersOfAnyType, requestGroupDetails, requestGuildEditorData } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { groupStore } from '#base/context/groups';
import { navigatorStore } from '#base/context/navigator';
import { systemStore } from '#base/context/system';

import { on, subscribeAll } from '../packetSubscriptions';

/** The join failure reason that opens the club window instead of an alert. */
const JOIN_FAIL_CLUB_REQUIRED = 4;

/** The club reason of a group edit failure. */
const EDIT_FAIL_CLUB_REQUIRED = 2;

export const registerGroupHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const {
        setGroupDetails,
        forgetGroup,
        closeGroupInfo,
        setGroupInfoJoinSent,
        updateGroupMember,
        openGroupCreation,
        openGroupEdit,
        closeGroupManagement,
        addGroupManagementRoom,
        setGuildEditorData,
        setCreatedGroupId,
        setHcRequiredFor,
        setGroupRoomExpectation,
        setGroupRoomInfo,
        closeGroupRoomInfo,
    } = groupStore.getState();

    /** One localized alert per reason, with the key as its own fallback. */
    const failureAlert = (titleKey: string, reasonKey: string) => {
        const { getLocalizationValue, showAlert } = systemStore.getState();

        showAlert(getLocalizationValue(titleKey), getLocalizationValue(reasonKey, reasonKey));
    };

    return subscribeAll(subscribe, [
        on(HabboGroupDetailsMessage, (data) => {
            setGroupDetails(data.data);
            setGroupRoomInfo(data.data.groupId);
        }),

        // Only a group a window is actually showing is worth asking about again.
        on(GroupDetailsChangedMessage, (data) => {
            const { infoGroupId, roomGroupId } = groupStore.getState();

            if ((infoGroupId !== data.groupId) && (roomGroupId !== data.groupId)) return;

            requestGroupDetails(send, data.groupId);
        }),

        on(HabboGroupDeactivatedMessage, (data) => {
            forgetGroup(data.groupId);

            const { expectedGroupId, roomGroupId } = groupStore.getState();

            if ((expectedGroupId === data.groupId) || (roomGroupId === data.groupId)) closeGroupRoomInfo();
        }),

        on(HabboGroupJoinFailedMessage, (data) => {
            // The join button may be pressed again.
            setGroupInfoJoinSent(false);

            if (Number(data.reason) === JOIN_FAIL_CLUB_REQUIRED) setHcRequiredFor('join');
            else failureAlert('group.joinfail.title', `group.joinfail.${data.reason}`);
        }),

        on(GuildEditFailedMessage, (data) => {
            if (Number(data.reason) === EDIT_FAIL_CLUB_REQUIRED) setHcRequiredFor('manage');
            else failureAlert('group.edit.fail.title', `group.edit.fail.${data.reason}`);
        }),

        // The wizard and the editor both need the badge parts; the request is skipped once they are in.
        on(GuildCreationInfoMessage, (data) => {
            openGroupCreation(data.data);
            requestGuildEditorData(send);
        }),

        on(GuildEditInfoMessage, (data) => {
            openGroupEdit(data.data);
            requestGuildEditorData(send);
        }),

        on(GuildEditorDataMessage, data => setGuildEditorData(data.data)),

        /*
         * The welcome window, and a walk to the new base room when that is not the room being stood
         * in. The banner is told to expect the new *group*, so the details that follow fill it.
         */
        on(GuildCreatedMessage, (data) => {
            setCreatedGroupId(data.groupId);
            closeGroupManagement();
            setGroupRoomExpectation(data.groupId);

            // `currentRoomId` is `RoomEntryInfoMessage`'s room, kept on leaving.
            if (navigatorStore.getState().currentRoomId === data.baseRoomId) return;

            forwardToRoom(send, data.baseRoomId);
        }),

        // A room made while the wizard is open joins its base room list.
        on(FlatCreatedMessage, (data) => {
            const { session } = groupStore.getState();

            if (!session || session.exists) return;

            addGroupManagementRoom(data.roomId, data.name);
        }),

        on(GuildMembersMessage, data => onGroupMembers(send, data.data)),

        on(GuildMembershipUpdatedMessage, (data) => {
            updateGroupMember(data.guildId, data.member);
        }),

        on(GuildMembershipRejectedMessage, data => reloadGroupMembers(send, data.guildId)),

        on(GroupMembershipRequestedMessage, data => reloadGroupMembers(send, data.groupId)),

        on(GuildMemberMgmtFailedMessage, (data) => {
            failureAlert('group.membermgmt.fail.title', `group.membermgmt.fail.${data.reason}`);
            reloadGroupMembersOfAnyType(send, data.guildId);
        }),

        // The answer to the count asked for before a kick: the confirmation names it, and its OK sends the kick.
        on(GuildMemberFurniCountInHQMessage, data => confirmGroupMemberKick(send, data.userId, data.furniCount)),

        /*
         * A room being entered names the group it belongs to, and the banner is drawn once that
         * group's details arrive. A room with no group clears it.
         */
        on(GetGuestRoomResultMessage, (data) => {
            if (!data.enterRoom) return;

            const groupId = data.roomInfo.groupId;

            setGroupRoomExpectation(groupId);

            if (groupId > 0) requestGroupDetails(send, groupId);
        }),

        /*
         * The details window and the banner belong to the room being left. The room entered is the
         * navigator's `currentRoomId`. The members window is not closed: it outlives a room change
         * in Flash too.
         */
        on(RoomEntryInfoMessage, () => {
            closeGroupInfo();
            closeGroupRoomInfo();
        }),

        on(CloseConnectionMessage, () => {
            closeGroupInfo();
            closeGroupRoomInfo();
        }),
    ]);
};
