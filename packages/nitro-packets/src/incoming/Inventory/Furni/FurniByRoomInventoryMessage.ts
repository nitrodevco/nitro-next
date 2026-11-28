// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** One room of the list: a room where some of the user's furniture stands, and how much of it. */
export interface IFurniByRoomInventoryRoom {
    roomId: number;
    roomName: string;
    /** Empty for a room that does not show its owner, unless it is the user's own. */
    ownerName: string;
    /** `RoomSettingsData.doorMode`: 6 is a room build 116 reads as frozen. */
    doorMode: number;
    furniCount: number;
}

/**
 * Build 116's `UnknownMessageEvent_d40e29` (parser `RoomAdPurchaseInfoEventParser_2` in the export,
 * whose error string names it `FurniByRoomInventoryParser`), the answer to
 * `RequestFurniByRoomComposer`: a count, then each room's id, name, owner's name, door mode and
 * furni count. The inventory's `furni_by_room` tab (`UnknownClass_8f8603`) is its one listener.
 * The header is the port's own (7720).
 */
export type FurniByRoomInventoryMessageType = {
    rooms: IFurniByRoomInventoryRoom[];
};

export class FurniByRoomInventoryMessage implements IIncomingPacket<FurniByRoomInventoryMessageType> {
    public parse(wrapper: IMessageDataWrapper): FurniByRoomInventoryMessageType {
        const rooms: IFurniByRoomInventoryRoom[] = [];

        let count = wrapper.readInt();

        while (count > 0) {
            rooms.push({
                roomId: wrapper.readInt(),
                roomName: wrapper.readString(),
                ownerName: wrapper.readString(),
                doorMode: wrapper.readInt(),
                furniCount: wrapper.readInt(),
            });

            count--;
        }

        return { rooms };
    }
}
