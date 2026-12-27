// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type FriendFurniCancelLockMessageType = {
    /** The lock that will not be sealed after all. */
    stuffId: number;
};

export class FriendFurniCancelLockMessage implements IIncomingPacket<FriendFurniCancelLockMessageType> {
    public parse(wrapper: IMessageDataWrapper): FriendFurniCancelLockMessageType {
        const packet: FriendFurniCancelLockMessageType = {
            stuffId: wrapper.readInt(),
        };

        return packet;
    }
}
