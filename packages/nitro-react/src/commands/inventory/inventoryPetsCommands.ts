/**
 * What the inventory's pets page does (`PetsModel`): the list, placing a pet, going to its room and
 * sending it on holiday (still "retirement" in the packets and the model).
 *
 * The room's owner drags a pet in and it is placed where dropped; anyone else may only drop it where
 * the room allows pets, and the server picks the tile (`PlacePetComposer` with 0,0).
 *
 * Where a pet is (`PetData.room`) comes only for a session that announced `pet_inventory_locations`;
 * its list also holds the pets in rooms. For other sessions the list is the inventory alone and
 * every room is `null`.
 */
import { PetType, RoomObjectCategoryEnum, RoomObjectPlacementSource, RoomObjectUserType } from '@nitrodevco/nitro-api';
import { ClientCapability, GetPetInventoryComposer, GetPetRetirementPriceComposer, hasClientCapability, PlacePetComposer, RetirePetComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { canRetireInventoryPet, InventoryPet, InventoryPetRoom, inventoryStore } from '#base/context/inventory';
import { getRoom, roomStore } from '#base/context/room';
import { systemStore, translate as t } from '#base/context/system';
import { getMonsterPlantPosture } from '#base/utils';

import { initializeRoomObjectInsert } from '../catalog/catalogPlacementCommands';
import { openClientLink } from '../system/clientLinkCommands';
import { hideInventoryForPlacement } from './inventoryCommands';

/**
 * One list at a time: asked again while one is on its way, that one is marked out of date and asked
 * again when it lands.
 */
export const requestPetInventory = (send: Send) => {
    const { petInventoryRequested, setPetInventoryRequest } = inventoryStore.getState();

    if (petInventoryRequested) {
        setPetInventoryRequest(true, true);

        return;
    }

    send(new GetPetInventoryComposer({}));
    setPetInventoryRequest(true, false);
};

/** Unless a list has arrived, asks for it and for the cost of retirement. */
export const checkPetInventoryInitialization = (send: Send) => {
    if (inventoryStore.getState().petListInitialized) return;

    requestPetInventory(send);
    send(new GetPetRetirementPriceComposer({}));
};

/**
 * A pet in the room session is in this room, whatever the list says, without the room's texts. A
 * monster plant in a room not the user's own is handed to `remember`, since it stays there when the
 * user leaves.
 */
const getPetRoomFromSession = (pet: InventoryPet, remember: (petId: number, room: InventoryPetRoom) => void): InventoryPetRoom | null => {
    const room = getRoom();
    const { isRoomOwner, getUserByWebId } = roomStore.getState();

    if (!room || !getUserByWebId(pet.id, RoomObjectUserType.Pet)) return null;

    const found: InventoryPetRoom = { id: room.roomId, name: '', description: '' };

    if (!isRoomOwner && (pet.figureData.typeId === PetType.MONSTERPLANT)) remember(pet.id, found);

    return found;
};

/**
 * An out of date list is dropped and asked for again. Otherwise pets no longer held go, and each
 * with no room named takes the one the session or an earlier look found.
 */
export const onPetInventory = (send: Send, incoming: Map<number, InventoryPet>) => {
    const { pets, petInventoryStale, petLocalRooms, setPetInventoryRequest, updatePets } = inventoryStore.getState();

    setPetInventoryRequest(false, false);

    if (petInventoryStale) {
        requestPetInventory(send);

        return;
    }

    const locations = hasClientCapability(ClientCapability.PetInventoryLocations);
    const localRooms = { ...petLocalRooms };
    const located = new Map<number, InventoryPet>();

    for (const pet of pets) {
        if (!incoming.has(pet.id)) delete localRooms[pet.id];
    }

    for (const pet of incoming.values()) {
        if (pet.room) delete localRooms[pet.id];

        const room = pet.room ?? (locations
            ? (getPetRoomFromSession(pet, (petId, found) => {
                    localRooms[petId] = found;
                }) ?? localRooms[pet.id] ?? null)
            : null);

        located.set(pet.id, (room === pet.room) ? pet : { ...pet, room });
    }

    updatePets(located, localRooms);
};

/** Adds or replaces the pet; a list on its way is then out of date. */
export const onPetAddedToInventory = (pet: InventoryPet) => {
    const { petInventoryRequested, addPet, setPetInventoryRequest } = inventoryStore.getState();

    addPet(pet);

    if (petInventoryRequested) setPetInventoryRequest(true, true);
};

/**
 * With `pet_inventory_locations` the pet has only left the inventory for a room: it is shown in this
 * room at once when the session has it, and the list is asked for again. Otherwise the pet is
 * removed.
 */
export const onPetRemovedFromInventory = (send: Send, petId: number) => {
    const { pets, removePet, setPetRoom, setPetLocalRoom } = inventoryStore.getState();

    if (!hasClientCapability(ClientCapability.PetInventoryLocations)) {
        removePet(petId);

        return;
    }

    const pet = pets.find(held => held.id === petId);
    const room = pet && getPetRoomFromSession(pet, setPetLocalRoom);

    if (room) setPetRoom(petId, room);

    requestPetInventory(send);
};

/** The figure the room engine draws a pet from. */
export const getInventoryPetFigureString = (figureData: { typeId: number; paletteId: number; color: string; customParts: number[] }): string => {
    const parts = [ figureData.typeId, figureData.paletteId, figureData.color ];

    for (let index = 0; index < figureData.customParts.length; index += 3) parts.push(figureData.customParts[index + 1], figureData.customParts[index + 2]);

    return parts.join(' ');
};

/**
 * The owner drags it in, which hides the inventory; anyone else sends the place packet where the
 * room allows pets, but a thumb dragged out of the grid (`dragged`) places nothing for them, though
 * it answers true. A pet in a room or on its way to retirement is not placed. Returns whether
 * anything started.
 */
export const placeInventoryPetToRoom = (send: Send, petId: number, dragged = false): boolean => {
    const { pets, petRetirementsPending } = inventoryStore.getState();
    const pet = pets.find(held => held.id === petId);

    if (!pet || pet.room || petRetirementsPending.includes(petId)) return false;

    const { isRoomOwner, allowPets } = roomStore.getState();
    const figure = getInventoryPetFigureString(pet.figureData);

    if (isRoomOwner) {
        const posture = getMonsterPlantPosture(pet.figureData.typeId, pet.level);

        // The mover's object id is the pet's own, negated, so it can never be a real room object;
        // the insert's type is the room object's user type, not the breed.
        if (!initializeRoomObjectInsert(RoomObjectPlacementSource.INVENTORY, -pet.id, RoomObjectCategoryEnum.Unit, RoomObjectUserType.Pet, figure, undefined, posture)) return false;

        hideInventoryForPlacement();

        return true;
    }

    if (!allowPets) return false;

    if (!dragged) send(new PlacePetComposer({ petId: pet.id, x: 0, y: 0 }));

    return true;
};

/**
 * The place button of a pet in a room: the inventory closes and `navigator/goto/<room>` takes the
 * user there.
 */
export const goToInventoryPetRoom = (send: Send, petId: number) => {
    const room = inventoryStore.getState().pets.find(held => held.id === petId)?.room;

    if (!room) return;

    systemStore.getState().hideWindow('inventory');
    openClientLink(send, `navigator/goto/${room.id}`);
};

/**
 * Sends the retirement for a pet that may be sent; while waiting, the button goes and the pet cannot
 * be placed.
 */
const retireInventoryPet = (send: Send, petId: number) => {
    const { pets, petRetirementPrice, petRetirementsPending, setPetRetirementPending } = inventoryStore.getState();

    if (!canRetireInventoryPet(pets.find(held => held.id === petId), petRetirementPrice, petRetirementsPending)) return;

    send(new RetirePetComposer({ petId }));
    setPetRetirementPending(petId, true);
};

/**
 * Opens the holiday confirmation, only while none is up. The price is shown only when the holiday
 * costs something. The page presses this only once the dialog's layout has loaded. Returns whether
 * it opened.
 */
export const askToRetireInventoryPet = (petId: number): boolean => {
    const { pets, petRetirementPrice, petRetirementsPending, petHolidayConfirm, setPetHolidayConfirm } = inventoryStore.getState();
    const pet = pets.find(held => held.id === petId);

    if (petHolidayConfirm || !pet || (petRetirementPrice === null) || !canRetireInventoryPet(pet, petRetirementPrice, petRetirementsPending)) return false;

    const description = t('inventory.pets.sendtoholiday.description', 'Send this pet on holiday permanently?');
    const price = (petRetirementPrice > 0) ? `\n\n${t('inventory.trading.info.creditvalue', '%value% credits').replace('%value%', String(petRetirementPrice))}` : '';

    setPetHolidayConfirm({
        petId: pet.id,
        caption: t('inventory.pets.sendtoholiday.title', 'Send your pet to holiday?'),
        message: `${pet.name}\n\n${description}${price}`,
    });

    return true;
};

/** Nothing is sent. */
export const closeInventoryPetHolidayConfirm = () => {
    const { petHolidayConfirm, setPetHolidayConfirm } = inventoryStore.getState();

    if (petHolidayConfirm) setPetHolidayConfirm(null);
};

/** Sends the holiday if the pet may still be sent. */
export const confirmInventoryPetHoliday = (send: Send) => {
    const { petHolidayConfirm, setPetHolidayConfirm } = inventoryStore.getState();

    if (!petHolidayConfirm) return;

    setPetHolidayConfirm(null);
    retireInventoryPet(send, petHolidayConfirm.petId);
};

/**
 * The answer to a retirement: the pet leaves the list (and a list on its way is out of date), or an
 * alert says it could not be sent.
 */
export const onPetRetirementResult = (petId: number, success: boolean) => {
    const { petRetirementsPending, petInventoryRequested, removePet, setPetRetirementPending, setPetInventoryRequest } = inventoryStore.getState();

    if (!petRetirementsPending.includes(petId)) return;

    setPetRetirementPending(petId, false);

    if (!success) {
        systemStore.getState().showAlert(t('inventory.pets.sendtoholiday.title', 'Send your pet to holiday?'), t('inventory.pets.sendtoholiday.error', 'Your pet could not be sent on holiday.'));

        return;
    }

    removePet(petId);

    if (petInventoryRequested) setPetInventoryRequest(true, true);
};
