/**
 * The user is a member of a group (`wf_cnd_actor_in_group`); inverted (`NOT_ACTOR_IS_GROUP_MEMBER`,
 * `wf_cnd_not_in_group`), is not.
 *
 * String param: the group id, or empty for the room's own group (`grouptype.0`). No int params. The
 * group dropdown lists the editing user's groups: they are asked for with
 * `GetGuildMembershipsComposer` when the edit starts, at most every `REQUEST_TIMEOUT` seconds
 * (`requestWiredGuildMemberships`), and the answer is read from `ctx.guildMemberships`.
 *
 * A group the user is not in any more shows as no selection and saves as empty.
 */
import { WIRED_DROPDOWN_NO_SELECTION } from '../../common/expandableDropdown';
import type { WiredElementContext, WiredElementDefinition } from '../../WiredElement';
import type { WiredTriggerable } from '../../WiredTriggerable';
import { ConditionCodes } from './conditionCodes';

/** Seconds between two group list requests. */
export const ACTOR_IS_GROUP_MEMBER_REQUEST_TIMEOUT = 5;
/** The `groupselection` radio: the room's group, or the one picked in the dropdown. */
export const ACTOR_IS_GROUP_MEMBER_ROOM_GROUP = 0;
export const ACTOR_IS_GROUP_MEMBER_PICKED_GROUP = 1;

export interface ActorIsGroupMemberConditionForm {
    /** `ACTOR_IS_GROUP_MEMBER_ROOM_GROUP` or `ACTOR_IS_GROUP_MEMBER_PICKED_GROUP`. */
    groupType: number;
    /** The dropdown's `selectedId`: a group id, or `WIRED_DROPDOWN_NO_SELECTION`. */
    groupId: number;
}

/** The picked group, or the room's; also used by `UsersInGroup`. */
export const createGroupMembershipForm = (triggerable: WiredTriggerable): ActorIsGroupMemberConditionForm => ({
    groupType: (triggerable.stringParam !== '') ? ACTOR_IS_GROUP_MEMBER_PICKED_GROUP : ACTOR_IS_GROUP_MEMBER_ROOM_GROUP,
    // Anything that is not a number is 0, as with `int(stringParam)`.
    groupId: (triggerable.stringParam === '') ? WIRED_DROPDOWN_NO_SELECTION : ((Number(triggerable.stringParam) | 0)),
});

/** The picked group's id while the dropdown has it selected, else empty. */
export const readGroupMembershipStringParam = (form: ActorIsGroupMemberConditionForm, ctx: WiredElementContext): string => {
    if (form.groupType !== ACTOR_IS_GROUP_MEMBER_PICKED_GROUP) return '';

    if (!ctx.guildMemberships.some(guild => guild.groupId === form.groupId)) return '';

    return form.groupId.toString();
};

export const actorIsGroupMemberCondition: WiredElementDefinition<ActorIsGroupMemberConditionForm> = {
    holder: 'condition',
    code: ConditionCodes.ACTOR_IS_GROUP_MEMBER,
    negativeCode: ConditionCodes.NOT_ACTOR_IS_GROUP_MEMBER,
    createForm: createGroupMembershipForm,
    readStringParam: readGroupMembershipStringParam,
};
