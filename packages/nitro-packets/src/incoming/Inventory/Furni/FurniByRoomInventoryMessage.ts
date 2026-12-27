// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** A room where some of the user's furniture stands, and how much of it. */
export interface IFurniByRoomInventoryRoom {
    roomId: number;
    roomName: string;
    /** Empty for a room that does not show its owner, unless it is the user's own. */
    ownerName: string;
    /** The room's door mode; 6 is a frozen room. */
    doorMode: number;
    furniCount: number;
}

/**
 * The answer to `RequestFurniByRoomComposer`: a count, then each room's id, name, owner's name, door
 * mode and furni count. The header is the port's own (7720).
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
