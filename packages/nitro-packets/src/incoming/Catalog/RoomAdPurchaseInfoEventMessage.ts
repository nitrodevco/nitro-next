// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** A room the user may advertise. */
export interface IRoomEntryData {
    roomId: number;
    roomName: string;
    hasControllers: boolean;
}

export type RoomAdPurchaseInfoEventMessageType = {
    /** A VIP user gets the VIP offer. */
    isVip: boolean;
    rooms: IRoomEntryData[];
};

/** The VIP flag, then a count and each room's id, name and controllers flag. */
export class RoomAdPurchaseInfoEventMessage implements IIncomingPacket<RoomAdPurchaseInfoEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): RoomAdPurchaseInfoEventMessageType {
        const isVip = wrapper.readBoolean();
        const rooms: IRoomEntryData[] = [];

        let count = wrapper.readInt();

        while (count > 0) {
            rooms.push({
                roomId: wrapper.readInt(),
                roomName: wrapper.readString(),
                hasControllers: wrapper.readBoolean(),
            });

            count--;
        }

        return { isVip, rooms };
    }
}
