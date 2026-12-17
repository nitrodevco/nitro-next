// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownMessageEvent_28cca9`: who may invite the user to groups, or why a change failed.
 * The header is the port's own (7764).
 */
export type GroupInvitationModeMessageType = {
    resultCode: number;
    mode: number;
};

export class GroupInvitationModeMessage implements IIncomingPacket<GroupInvitationModeMessageType> {
    public parse(wrapper: IMessageDataWrapper): GroupInvitationModeMessageType {
        return {
            resultCode: wrapper.readInt(),
            mode: wrapper.readInt(),
        };
    }
}
