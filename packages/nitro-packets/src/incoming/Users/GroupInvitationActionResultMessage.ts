// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { GroupOverviewParser, IGroupOverview } from '../Data/GroupOverviewParser';

/** `GroupInvitationActionResultMessageType.action`. */
export const GROUP_INVITATION_ACTION_ACCEPT = 0;
export const GROUP_INVITATION_ACTION_REJECT = 1;
export const GROUP_INVITATION_ACTION_CANCEL = 2;
export const GROUP_INVITATION_ACTION_REJECT_ALL = 3;

/**
 * Build 140's `UnknownMessageEvent_af99ee` (parser `UnknownClass_f92907`): what became of an
 * answer to an invitation, of taking one back or of rejecting them all. The header is the port's
 * own (7761).
 */
export type GroupInvitationActionResultMessageType = {
    invitationId: number;
    groupId: number;
    /** One of `GROUP_INVITATION_ACTION_*`. */
    action: number;
    /** 0, else the reason (`groups.result.<n>`). */
    resultCode: number;
    /** The invitation is still open, so its row stays. */
    stillPending: boolean;
    /** How many invitations are left, when the server says. */
    pendingCount: number | null;
    /** The group as it is now, when the server says. */
    group: IGroupOverview | null;
};

export class GroupInvitationActionResultMessage implements IIncomingPacket<GroupInvitationActionResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): GroupInvitationActionResultMessageType {
        return {
            invitationId: wrapper.readInt(),
            groupId: wrapper.readInt(),
            action: wrapper.readInt(),
            resultCode: wrapper.readInt(),
            stillPending: wrapper.readBoolean(),
            pendingCount: wrapper.readBoolean() ? wrapper.readInt() : null,
            group: wrapper.readBoolean() ? GroupOverviewParser(wrapper) : null,
        };
    }
}
