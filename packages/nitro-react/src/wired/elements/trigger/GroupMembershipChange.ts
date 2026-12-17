/**
 * Build 140's `UnknownDefaultTriggerConf_b795cd` - fires when a user joins or leaves a group.
 *
 * String param: the group id, or empty for the room's own group, picked as `ActorIsGroupMember` picks
 * it (the editing user's groups, asked for when the edit starts). Int params: `[ 0 joins, 1 leaves ]`.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { type ActorIsGroupMemberConditionForm, createGroupMembershipForm, readGroupMembershipStringParam } from '../condition/ActorIsGroupMember';
import { TriggerConfCodes } from './triggerCodes';

/** Seconds between two group list requests. */
export const GROUP_MEMBERSHIP_CHANGE_REQUEST_TIMEOUT = 5;

export interface GroupMembershipChangeTriggerForm extends ActorIsGroupMemberConditionForm {
    /** 0 joins, 1 leaves. */
    change: number;
}

export const groupMembershipChangeTrigger: WiredElementDefinition<GroupMembershipChangeTriggerForm> = {
    holder: 'trigger',
    code: TriggerConfCodes.GROUP_MEMBERSHIP_CHANGE,
    createForm: triggerable => ({ ...createGroupMembershipForm(triggerable), change: getWiredInt(triggerable, 0) }),
    readIntParams: form => [ form.change ],
    readStringParam: readGroupMembershipStringParam,
};
