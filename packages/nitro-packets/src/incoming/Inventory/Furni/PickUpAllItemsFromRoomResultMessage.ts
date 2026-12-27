// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to `PickUpAllItemsFromRoomComposer`: the room, and whether the user's furniture was
 * taken back from it. The header is the port's own (7721).
 */
export type PickUpAllItemsFromRoomResultMessageType = {
    roomId: number;
    success: boolean;
};

export class PickUpAllItemsFromRoomResultMessage implements IIncomingPacket<PickUpAllItemsFromRoomResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): PickUpAllItemsFromRoomResultMessageType {
        return {
            roomId: wrapper.readInt(),
            success: wrapper.readBoolean(),
        };
    }
}
