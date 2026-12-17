/**
 * Build 140's `UnknownDefaultActionType_614c90` - invites the selected users to a group the editing
 * user owns, or removes them from it. One class with two codes there, two definitions here.
 *
 * Int params: `[ group id ]`, and for the removal `[ group id, cancel an open invitation ]`. The
 * groups on offer come with the box (`wiredContext.groups`); a saved group that is not among them
 * shows as "select a group" and saves as 0, as no group does.
 */
import type { WiredDropdownOption } from '../../common/expandableDropdown';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt, type WiredTriggerable } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';

/** The id of the dropdown's "no group" entry, and what is saved for it. */
export const GROUP_ACTION_NO_GROUP = 0;

export interface GroupMembershipActionForm {
    groupId: number;
    /** The removal's "cancel group invitation"; the invitation has no such option and never saves it. */
    cancelInvitation: boolean;
}

const isOwnedGroup = (triggerable: WiredTriggerable, groupId: number): boolean => (triggerable.wiredContext.groups ?? []).some(group => group.id === groupId);

/**
 * The dropdown's entries: the owned groups, after a "select a group" entry while the box holds none of
 * them - or only "you do not own any groups".
 */
export const groupMembershipActionOptions = (triggerable: WiredTriggerable): WiredDropdownOption[] => {
    const groups = triggerable.wiredContext.groups ?? [];

    if (groups.length === 0) return [ { id: GROUP_ACTION_NO_GROUP, label: '${wiredfurni.params.group.none}' } ];

    const options = groups.map(group => ({ id: group.id, label: group.name }));

    return isOwnedGroup(triggerable, getWiredInt(triggerable, 0)) ? options : [ { id: GROUP_ACTION_NO_GROUP, label: '${wiredfurni.params.group.select}' }, ...options ];
};

const createForm = (triggerable: WiredTriggerable): GroupMembershipActionForm => {
    const groupId = getWiredInt(triggerable, 0);

    return {
        groupId: isOwnedGroup(triggerable, groupId) ? groupId : GROUP_ACTION_NO_GROUP,
        cancelInvitation: getWiredBoolean(triggerable, 1),
    };
};

export const inviteToGroupAction: WiredElementDefinition<GroupMembershipActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.INVITE_TO_GROUP,
    createForm,
    readIntParams: form => [ form.groupId ],
};

export const removeFromGroupAction: WiredElementDefinition<GroupMembershipActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.REMOVE_FROM_GROUP,
    createForm,
    readIntParams: form => [ form.groupId, form.cancelInvitation ? 1 : 0 ],
};
