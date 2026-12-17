// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { GroupOverviewParser, IGroupOverview } from '../Data/GroupOverviewParser';

/** `GroupInvitationUpdateMessageType.changeType`. */
export const GROUP_INVITATION_ADDED = 0;
export const GROUP_INVITATION_REMOVED = 1;

/** What an added invitation says beside its id. */
export interface IGroupInvitation {
    /**
     * The room the invitation came from, which the popup's "do not show again in this room" is kept
     * by; 0 shows a notification instead of the popup.
     */
    roomId: number;
    group: IGroupOverview;
    /** 0 is a wired. */
    inviterId: number;
    inviterName: string;
}

/**
 * Build 140's `UnknownMessageEvent_ad8a79` (parser `UnknownClass_859a3d`): an invitation to a group
 * came in or went away. The header is the port's own (7762).
 */
export type GroupInvitationUpdateMessageType = {
    /** `GROUP_INVITATION_ADDED` or `GROUP_INVITATION_REMOVED`. */
    changeType: number;
    invitationId: number;
    groupId: number;
    pendingCount: number;
    /** Only for an added one. */
    invitation: IGroupInvitation | null;
};

export class GroupInvitationUpdateMessage implements IIncomingPacket<GroupInvitationUpdateMessageType> {
    public parse(wrapper: IMessageDataWrapper): GroupInvitationUpdateMessageType {
        const packet: GroupInvitationUpdateMessageType = {
            changeType: wrapper.readInt(),
            invitationId: wrapper.readInt(),
            groupId: wrapper.readInt(),
            pendingCount: wrapper.readInt(),
            invitation: null,
        };

        if (packet.changeType === GROUP_INVITATION_ADDED) {
            packet.invitation = {
                roomId: wrapper.readInt(),
                group: GroupOverviewParser(wrapper),
                inviterId: wrapper.readInt(),
                inviterName: wrapper.readString(),
            };
        }

        return packet;
    }
}
