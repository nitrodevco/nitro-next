// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** Who may invite the user to groups, or why a change failed. The header is the port's own (7764). */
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
