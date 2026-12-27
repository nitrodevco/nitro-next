// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type GuildEditFailedMessageType = {
    /** `group.edit.fail.<reason>`; 2 is "club membership required" and opens the HC window instead. */
    reason: number;
};

export class GuildEditFailedMessage implements IIncomingPacket<GuildEditFailedMessageType> {
    public parse(wrapper: IMessageDataWrapper): GuildEditFailedMessageType {
        return {
            reason: wrapper.readInt(),
        };
    }
}
