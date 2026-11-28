// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownMessageEvent_dde88f` (parser `UnknownClass_9f94f1`, whose error string names
 * it `PickUpAllItemsFromRoomResultParser`), the answer to `PickUpAllItemsFromRoomComposer`: the
 * room, and whether the user's furniture was taken back from it. The inventory's `furni_by_room`
 * tab (`UnknownClass_8f8603`) is its one listener. The header is the port's own (7721).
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
