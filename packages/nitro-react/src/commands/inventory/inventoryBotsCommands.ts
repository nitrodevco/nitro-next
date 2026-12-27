/**
 * What the inventory's bots page does (`BotsModel`). Only the room's owner can place a bot, and only
 * by dragging it in, so `PlaceBotComposer` is never sent from here.
 */
import { RoomObjectCategoryEnum, RoomObjectPlacementSource, RoomObjectUserType } from '@nitrodevco/nitro-api';
import { GetBotInventoryComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { inventoryStore } from '#base/context/inventory';
import { roomStore } from '#base/context/room';

import { initializeRoomObjectInsert } from '../catalog/catalogPlacementCommands';
import { hideInventoryForPlacement } from './inventoryCommands';

export const requestBotInventory = (send: Send) => send(new GetBotInventoryComposer({}));

/** Asks for the list unless one has arrived. */
export const checkBotInventoryInitialization = (send: Send) => {
    if (inventoryStore.getState().botListInitialized) return;

    requestBotInventory(send);
};

/**
 * The owner drags the bot in, which hides the inventory until it is dropped. Returns whether the
 * drag started.
 */
export const placeInventoryBotToRoom = (botId: number): boolean => {
    const { bots } = inventoryStore.getState();
    const bot = bots.find(held => held.id === botId);

    if (!bot) return false;

    if (!roomStore.getState().isRoomOwner) return false;

    // The mover's object id is the bot's own, negated, so it can never be a real room object; the
    // insert's type is the room object's user type.
    if (!initializeRoomObjectInsert(RoomObjectPlacementSource.INVENTORY, -bot.id, RoomObjectCategoryEnum.Unit, RoomObjectUserType.RentableBot, bot.figure)) return false;

    hideInventoryForPlacement();

    return true;
};
