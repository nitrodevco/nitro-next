// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type HabboGroupDeactivatedMessageType = {
    groupId: number;
};

/** The group was deleted; every window showing it closes. */
export class HabboGroupDeactivatedMessage implements IIncomingPacket<HabboGroupDeactivatedMessageType> {
    public parse(wrapper: IMessageDataWrapper): HabboGroupDeactivatedMessageType {
        return {
            groupId: wrapper.readInt(),
        };
    }
}
