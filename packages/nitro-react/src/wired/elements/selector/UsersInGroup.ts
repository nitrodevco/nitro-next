/**
 * Selects the members of the room's group (`grouptype.0`) or of a chosen group of the user's own
 * (`grouptype.1`, with the group dropdown) (`USERS_IN_GROUP`).
 *
 * String param: the chosen group's id, or empty for the room's group. The dropdown lists
 * `ctx.guildMemberships`, which the view asks for when the edit starts (at most once every
 * `USERS_IN_GROUP_REQUEST_TIMEOUT` seconds, `requestWiredGuildMemberships`).
 *
 * The id is sent only while it is among the listed groups, as in Flash: a group the user has left,
 * or a save before `GuildMemberships` arrived, saves the room's group.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { ActorIsGroupMemberConditionForm, createGroupMembershipForm, readGroupMembershipStringParam } from '../condition/ActorIsGroupMember';
import { SelectorCodes } from './selectorCodes';

/** Seconds between two `GetGuildMembershipsMessageComposer`. */
export const USERS_IN_GROUP_REQUEST_TIMEOUT = 5;

/** The same as `ActorIsGroupMember`, so the form, the param and the view are that condition's. */
export const usersInGroupSelector: WiredElementDefinition<ActorIsGroupMemberConditionForm> = {
    holder: 'selector',
    code: SelectorCodes.USERS_IN_GROUP,
    createForm: createGroupMembershipForm,
    readStringParam: readGroupMembershipStringParam,
};
