// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type HabboGroupJoinFailedMessageType = {
    /** `group.joinfail.<reason>`; 4 is "club membership required" and opens the HC window instead. */
    reason: number;
};

export class HabboGroupJoinFailedMessage implements IIncomingPacket<HabboGroupJoinFailedMessageType> {
    public parse(wrapper: IMessageDataWrapper): HabboGroupJoinFailedMessageType {
        return {
            reason: wrapper.readInt(),
        };
    }
}
