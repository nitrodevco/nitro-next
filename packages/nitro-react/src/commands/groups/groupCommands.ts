/**
 * What the group windows do (`HabboGroupsManager` and its window controllers); state is in
 * `context/groups`.
 *
 * As in the client, `ApproveAllMembershipRequestsComposer` has no caller: no control of
 * `guild_members_window` accepts all.
 */
import { ClubLevelEnum } from '@nitrodevco/nitro-api';
import {
    AddAdminRightsToMemberComposer,
    ApproveMembershipRequestComposer,
    CreateGuildComposer,
    DeactivateGuildComposer,
    DeselectFavouriteHabboGroupComposer,
    EventLogComposer,
    GetExtendedProfileByNameComposer,
    GetGuildCreationInfoComposer,
    GetGuildEditInfoComposer,
    GetGuildEditorDataComposer,
    GetGuildMembersComposer,
    GetHabboGroupDetailsComposer,
    GetMemberGuildItemCountComposer,
    GUILD_MEMBER_SEARCH_MEMBERS,
    IMemberData,
    isGuildMemberAdmin,
    isGuildMemberBlocked,
    isGuildMemberInvited,
    isGuildMemberMember,
    isGuildMemberOwner,
    JoinHabboGroupComposer,
    KickMemberComposer,
    RejectMembershipRequestComposer,
    RemoveAdminRightsFromMemberComposer,
    SelectFavouriteHabboGroupComposer,
    UnblockGroupMemberComposer,
    UpdateGuildBadgeComposer,
    UpdateGuildColorsComposer,
    UpdateGuildIdentityComposer,
    UpdateGuildSettingsComposer,
} from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import {
    badgeSettingsFromLayers,
    GROUP_MANAGEMENT_VIEW_BADGE,
    GROUP_MANAGEMENT_VIEW_COLORS,
    GROUP_MANAGEMENT_VIEW_IDENTITY,
    GROUP_MANAGEMENT_VIEW_SETTINGS,
    GROUP_MAX_DESCRIPTION_LENGTH,
    GROUP_MAX_NAME_LENGTH,
    groupStore,
    limitGroupManagementStep,
} from '#base/context/groups';
import { navigatorStore } from '#base/context/navigator';
import { notificationStore } from '#base/context/notifications';
import { configBoolean, systemStore, translate as t } from '#base/context/system';
import { ClientGates, hasClientGate, userStore } from '#base/context/user';

import { openClubCenter } from '../catalog/catalogClubCommands';
import { refreshGuildSelector } from '../catalog/catalogGuildCommands';
import { goToRoom, performNavigatorSearch } from '../navigator/navigatorCommands';
import { openClientLink } from '../system/clientLinkCommands';
import { cancelGroupInvitation } from './groupsOverviewCommands';

/** Every group action logs against this category. */
const GROUPS_TRACKING_CATEGORY = 'HabboGroups';

/** The VIP club level. */
export const hasGroupVip = (): boolean => Number(userStore.getState().clubLevel) >= Number(ClubLevelEnum.Vip);

/** A moderator may delete a group they do not own. */
export const canDeleteAnyGroup = (): boolean => hasClientGate(ClientGates.DeleteAnyGroup);

/** Asks for the details and for the window to open. */
export const openGroupInfo = (send: Send, groupId: number) => send(new GetHabboGroupDetailsComposer({ groupId, openDetails: true }));

/** The details without the window: a refresh, or a group only being named. */
export const requestGroupDetails = (send: Send, groupId: number) => send(new GetHabboGroupDetailsComposer({ groupId, openDetails: false }));

/** A group badge was clicked. */
export const showGroupBadgeInfo = (send: Send, groupId: number) => {
    openGroupInfo(send, groupId);
    send(new EventLogComposer({ event: GROUPS_TRACKING_CATEGORY, data: `${groupId}`, action: 'badge clicked', extraString: '', extraInt: 0 }));
};

/** A group in the profile's list was picked. */
export const selectProfileGroup = (send: Send, groupId: number) => {
    requestGroupDetails(send, groupId);
    send(new EventLogComposer({ event: GROUPS_TRACKING_CATEGORY, data: `${groupId}`, action: 'select', extraString: '', extraInt: 0 }));
};

export const toggleProfileFavouriteGroup = (send: Send, groupId: number, favourite: boolean) => {
    send(favourite ? new DeselectFavouriteHabboGroupComposer({ groupId }) : new SelectFavouriteHabboGroupComposer({ groupId }));
    send(new EventLogComposer({ event: GROUPS_TRACKING_CATEGORY, data: `${groupId}`, action: favourite ? 'clear favourite' : 'make favourite', extraString: '', extraInt: 0 }));
};

export const joinGroup = (send: Send, groupId: number) => {
    send(new JoinHabboGroupComposer({ groupId }));
    send(new EventLogComposer({ event: GROUPS_TRACKING_CATEGORY, data: `${groupId}`, action: 'join', extraString: '', extraInt: 0 }));
};

export const goToGroupBaseRoom = (send: Send, groupId: number, roomId: number) => {
    goToRoom(send, roomId);
    send(new EventLogComposer({ event: GROUPS_TRACKING_CATEGORY, data: `${groupId}`, action: 'base', extraString: '', extraInt: 0 }));
};

/** The navigator's `performSearch("groups")`. */
export const showGroupBases = (send: Send) => {
    const { setFilterType, setSearchFilter } = navigatorStore.getState();

    setFilterType('group');
    setSearchFilter('');

    performNavigatorSearch(send, 'groups');
};

/** The details window's owner line; the profile is asked for by the name the group gives. */
export const openGroupOwnerProfile = (send: Send, ownerName: string) => send(new GetExtendedProfileByNameComposer({ userName: ownerName }));

/** The groups window's create button. Without the club it leads to the club centre. */
export const createGroupFromOverview = (send: Send) => {
    if (!hasGroupVip()) {
        openClientLink(send, 'habboUI/open/hccenter');
        notificationStore.getState().addNotification('${groups.create.hc_required}', 'info');

        return;
    }

    send(new GetGuildCreationInfoComposer({}));
};

export const openGroupFurniCatalog = () => systemStore.getState().showWindow('catalog', { pageName: 'guild_custom_furni' });

export const openGroupForum = (send: Send, groupId: number) => openClientLink(send, `groupforum/${groupId}`);

export const deleteGroup = (send: Send, groupId: number) => {
    systemStore.getState().showConfirm(t('group.deleteconfirm.title'), t('group.deleteconfirm.desc'), () => send(new DeactivateGuildComposer({ groupId })));
};

/** The furniture count comes first; the confirmation it raises sends the kick. */
export const requestGroupMemberKick = (send: Send, groupId: number, userId: number, blocked: boolean = false) => {
    groupStore.getState().setGroupPendingKick({ guildId: groupId, userId, blocked });

    send(new GetMemberGuildItemCountComposer({ groupId, userId }));
};

/** Leaving is kicking yourself. */
export const leaveGroup = (send: Send, groupId: number) => requestGroupMemberKick(send, groupId, userStore.getState().userId);

/**
 * The furniture count arrived, so the confirmation can name it. Leaving and blocking have their own
 * wording.
 */
export const confirmGroupMemberKick = (send: Send, userId: number, furniCount: number) => {
    const { pendingKick, members, setGroupPendingKick } = groupStore.getState();

    if (!pendingKick) return;

    const { showConfirm } = systemStore.getState();
    const isSelf = userId === userStore.getState().userId;
    const prefix = pendingKick.blocked ? 'group.block' : 'group.kick';
    const userName = members?.entries.find(entry => entry.userId === userId)?.userName ?? '';
    const amount = `${furniCount}`;

    const [ titleKey, messageKey, replacements ] = isSelf
        ? (furniCount > 0)
                ? [ 'group.leaveconfirm.title', 'group.leaveconfirm.desc', { amount } ]
                : [ 'group.leaveconfirm.title', 'group.leaveconfirm_nofurni.desc', {} ]
        : (furniCount > 0)
                ? [ `${prefix}confirm.title`, `${prefix}confirm.desc`, { amount, user: userName } ]
                : [ `${prefix}confirm.title`, `${prefix}confirm_nofurni.desc`, { user: userName } ];

    showConfirm(
        t(titleKey),
        t(messageKey, '', replacements),
        () => {
            send(new KickMemberComposer({ guildId: pendingKick.guildId, userId: pendingKick.userId, blocked: pendingKick.blocked }));

            const { infoGroupId, closeGroupInfo } = groupStore.getState();

            // A group just left is not shown on.
            if (isSelf && (infoGroupId === pendingKick.guildId)) closeGroupInfo();
        },
        { onClose: () => setGroupPendingKick(undefined) },
    );
};

/** Needs `groupMembers.enabled`; a second click on the group shown closes the window. */
export const toggleGroupMembers = (send: Send, groupId: number, searchType: number = GUILD_MEMBER_SEARCH_MEMBERS) => {
    if (!configBoolean('groupMembers.enabled')) return;

    const { members, membersGroupId, openGroupMembers, closeGroupMembers } = groupStore.getState();

    if (members && (membersGroupId === groupId)) {
        closeGroupMembers();

        return;
    }

    openGroupMembers(groupId);

    send(new GetGuildMembersComposer({ groupId, pageIndex: 0, searchText: '', searchType }));
};

/** The one link every row carries; its meaning is the member's type. An owner's row has no action. */
export const applyGroupMemberAction = (send: Send, member: IMemberData) => {
    const { members } = groupStore.getState();

    if (!members || isGuildMemberOwner(member)) return;

    const groupId = members.groupId;

    if (isGuildMemberBlocked(member)) send(new UnblockGroupMemberComposer({ groupId, userId: member.userId }));
    else if (isGuildMemberAdmin(member)) send(new RemoveAdminRightsFromMemberComposer({ groupId, userId: member.userId }));
    else if (isGuildMemberMember(member)) send(new AddAdminRightsToMemberComposer({ groupId, userId: member.userId }));
    else send(new ApproveMembershipRequestComposer({ groupId, userId: member.userId }));
};

/** A member is kicked, an invitation taken back, a pending request turned down. */
export const removeGroupMember = (send: Send, member: IMemberData) => {
    const { members } = groupStore.getState();

    if (!members || isGuildMemberOwner(member)) return;

    if (isGuildMemberMember(member)) requestGroupMemberKick(send, members.groupId, member.userId);
    else if (isGuildMemberInvited(member)) cancelGroupInvitation(send, members.groupId, member.invitationId);
    else send(new RejectMembershipRequestComposer({ groupId: members.groupId, userId: member.userId }));
};

export const blockGroupMember = (send: Send, member: IMemberData) => {
    const { members } = groupStore.getState();

    if (!members || isGuildMemberOwner(member) || !isGuildMemberMember(member)) return;

    requestGroupMemberKick(send, members.groupId, member.userId, true);
};

/** Asked for once a session, whichever window needs it. */
export const requestGuildEditorData = (send: Send) => {
    if (groupStore.getState().editorData) return;

    send(new GetGuildEditorDataComposer({}));
};

export const openGroupManagement = (send: Send, groupId: number) => send(new GetGuildEditInfoComposer({ groupId }));

/**
 * What a step has to hold before it may be left: raises the step's alert and answers false, as in
 * Flash. The badge step only closes the part picker.
 */
const validateGroupManagementView = (): boolean => {
    const { session, step, pickingLayerIndex, closeBadgePartPicker, setGroupWarnedControllersRoom } = groupStore.getState();

    if (!session) return false;

    const { showAlert } = systemStore.getState();

    switch (step) {
        case GROUP_MANAGEMENT_VIEW_IDENTITY: {
            if (!session.exists) {
                const baseRoom = session.ownedRooms.find(room => room.roomId === session.baseRoomId);

                if (!session.name.length || !baseRoom || (baseRoom.roomId === 0)) {
                    showAlert(t('group.edit.error.title'), t('group.edit.error.no.name.or.room.selected'));

                    return false;
                }

                // Warned once per room: warning about the same one twice would never let them past.
                if (baseRoom.hasControllers && (session.warnedControllersRoomId !== baseRoom.roomId)) {
                    setGroupWarnedControllersRoom(baseRoom.roomId);
                    showAlert(t('group.edit.error.warning'), t('group.edit.error.controllers'));

                    return false;
                }
            }

            if (session.name.length > GROUP_MAX_NAME_LENGTH) {
                showAlert(t('group.edit.error.title'), t('group.edit.error.name.length'));

                return false;
            }

            if (session.description.length >= GROUP_MAX_DESCRIPTION_LENGTH) {
                showAlert(t('group.edit.error.title'), t('group.edit.error.desc.length'));

                return false;
            }

            return true;
        }
        case GROUP_MANAGEMENT_VIEW_BADGE:
            if (pickingLayerIndex !== undefined) closeBadgePartPicker();

            return true;
        case GROUP_MANAGEMENT_VIEW_COLORS:
            if (!session.primaryColorId || !session.secondaryColorId) {
                showAlert(t('group.edit.error.title'), t('group.edit.error.no.color.selected'));

                return false;
            }

            return true;
        default:
            return true;
    }
};

/**
 * An existing group saves the step being left (only its owner sends). The creation wizard saves
 * nothing: it all goes out in `CreateGuildComposer`. Leaving the identity, badge or colour step also
 * tells the catalogue's guild selector.
 */
const saveGroupManagementView = (send: Send) => {
    const { session, step, editorData } = groupStore.getState();

    if (!session || !session.exists) return;

    const { isOwner } = session;

    switch (step) {
        case GROUP_MANAGEMENT_VIEW_IDENTITY:
            if (isOwner) send(new UpdateGuildIdentityComposer({ groupId: session.groupId, groupName: session.name, groupDescription: session.description }));

            refreshGuildSelector(send);

            return;
        case GROUP_MANAGEMENT_VIEW_BADGE:
            if (isOwner) send(new UpdateGuildBadgeComposer({ groupId: session.groupId, badgeSettings: badgeSettingsFromLayers(session.layers, editorData) }));

            refreshGuildSelector(send);

            return;
        case GROUP_MANAGEMENT_VIEW_COLORS:
            if (isOwner) {
                send(new UpdateGuildColorsComposer({
                    groupId: session.groupId,
                    primaryColorId: session.primaryColorId,
                    secondaryColorId: session.secondaryColorId,
                }));
            }

            refreshGuildSelector(send);

            return;
        case GROUP_MANAGEMENT_VIEW_SETTINGS:
            if (isOwner) send(new UpdateGuildSettingsComposer({ groupId: session.groupId, guildType: session.guildType, rightsLevel: session.rightsLevel }));

            return;
        default:
    }
};

/** Validates, saves what is being left, then moves. A step that does not validate stays put. */
export const goToGroupManagementStep = (send: Send, step: number) => {
    const { session, step: current, setGroupManagementStep, seedGroupColorsFromBadge } = groupStore.getState();

    if (!session || (step === current) || !validateGroupManagementView()) return;

    saveGroupManagementView(send);

    setGroupManagementStep(session.exists ? step : limitGroupManagementStep(step));

    // The colour step of a new group starts from the badge's colours.
    if (groupStore.getState().step === GROUP_MANAGEMENT_VIEW_COLORS) seedGroupColorsFromBadge();
};

/** An existing group saves the open tab first, and a tab that does not validate keeps the window open. */
export const closeGroupManagement = (send: Send) => {
    const { session, closeGroupManagement: close } = groupStore.getState();

    if (session?.exists) {
        if (!validateGroupManagementView()) return;

        saveGroupManagementView(send);
    }

    close();
};

export const buyGroup = (send: Send) => {
    const { session, editorData, setGroupWarnedControllersRoom } = groupStore.getState();

    if (!session) return;

    const baseRoom = session.ownedRooms.find(room => room.roomId === session.baseRoomId);

    if (!baseRoom) return;

    setGroupWarnedControllersRoom(0);

    send(new CreateGuildComposer({
        groupName: session.name,
        groupDescription: session.description,
        roomId: baseRoom.roomId,
        primaryColorId: session.primaryColorId,
        secondaryColorId: session.secondaryColorId,
        badgeSettings: badgeSettingsFromLayers(session.layers, editorData),
    }));
};

export const openGroupVipPurchase = (send: Send) => openClubCenter(send);
