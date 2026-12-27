// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type UserHabbiconStatusChangedMessageType = {
    habbiconId: number;
    habbiconState: number;
};

/** One of the user's habbicons changed state. */
export class UserHabbiconStatusChangedMessage implements IIncomingPacket<UserHabbiconStatusChangedMessageType> {
    public parse(wrapper: IMessageDataWrapper): UserHabbiconStatusChangedMessageType {
        const habbiconId = wrapper.readInt();
        const habbiconState = wrapper.readInt();

        return { habbiconId, habbiconState };
    }
}
