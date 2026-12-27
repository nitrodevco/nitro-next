/**
 * The By Room tab's packets. Registered even with the tab off: nothing is asked for then, so nothing
 * is taken.
 */
import { FurniByRoomInventoryMessage, GetGuestRoomResultMessage, PickUpAllItemsFromRoomResultMessage } from '@nitrodevco/nitro-packets';

import { onFurniByRoomGuestRoom, onFurniByRoomInventory, onPickUpAllItemsFromRoomResult } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerInventoryFurniByRoomHandlers = ({ send, subscribe }: WebSocketConnection) => subscribeAll(subscribe, [
    on(FurniByRoomInventoryMessage, data => onFurniByRoomInventory(send, data.rooms)),

    on(GetGuestRoomResultMessage, data => onFurniByRoomGuestRoom(data)),

    on(PickUpAllItemsFromRoomResultMessage, data => onPickUpAllItemsFromRoomResult(send, data.roomId, data.success)),
]);
