/**
 * The three listeners of the inventory's `furni_by_room` tab in Habbo's build 116
 * (`UnknownClass_8f8603`'s constructor): the rooms where the user's furniture stands, the guest
 * room answers that give a selected room's details, and a pick-up's result. What each does is
 * `inventoryFurniByRoomCommands`.
 *
 * Build 116 registers them whether or not the tab exists (`enable_furni_by_room_fetching`); with
 * the tab off nothing asks, so the first and last never arrive and the second finds no room it
 * asked about.
 */
import { FurniByRoomInventoryMessage, GetGuestRoomResultMessage, PickUpAllItemsFromRoomResultMessage } from '@nitrodevco/nitro-packets';

import { onFurniByRoomGuestRoom, onFurniByRoomInventory, onPickUpAllItemsFromRoomResult } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerInventoryFurniByRoomHandlers = ({ send, subscribe }: WebSocketConnection) => subscribeAll(subscribe, [
    // `unk_40d283`.
    on(FurniByRoomInventoryMessage, data => onFurniByRoomInventory(send, data.rooms)),

    // `unk_3ec977`.
    on(GetGuestRoomResultMessage, data => onFurniByRoomGuestRoom(data)),

    // `unk_ae428c`.
    on(PickUpAllItemsFromRoomResultMessage, data => onPickUpAllItemsFromRoomResult(send, data.roomId, data.success)),
]);
