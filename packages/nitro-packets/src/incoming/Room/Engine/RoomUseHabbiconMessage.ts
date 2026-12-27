// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type RoomUseHabbiconMessageType = {
    roomIndex: number;
    habbiconId: number;
};

/** The user at `roomIndex` plays a habbicon in the room. */
export class RoomUseHabbiconMessage implements IIncomingPacket<RoomUseHabbiconMessageType> {
    public parse(wrapper: IMessageDataWrapper): RoomUseHabbiconMessageType {
        const roomIndex = wrapper.readInt();
        const habbiconId = wrapper.readInt();

        return { roomIndex, habbiconId };
    }
}
