// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type FriendFurniOtherLockConfirmedMessageType = {
    /** The lock whose other half has now agreed. */
    stuffId: number;
};

export class FriendFurniOtherLockConfirmedMessage implements IIncomingPacket<FriendFurniOtherLockConfirmedMessageType> {
    public parse(wrapper: IMessageDataWrapper): FriendFurniOtherLockConfirmedMessageType {
        const packet: FriendFurniOtherLockConfirmedMessageType = {
            stuffId: wrapper.readInt(),
        };

        return packet;
    }
}
