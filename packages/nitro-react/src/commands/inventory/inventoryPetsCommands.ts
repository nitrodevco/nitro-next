/**
 * What the inventory's pets page does - the methods of `inventory/pets/PetsModel` that talk to the
 * server, the room engine or the room session, as Habbo's build 128 has them (the model is build
 * 116's): `requestInitialization` (through `HabboInventory.checkCategoryInitilization`),
 * `requestPetInventory`, the list and the single pets `IncomingMessages` hands it, `placePetToRoom`,
 * going to a pet's room and sending a pet on holiday - build 116's retirement, which the packets and
 * the model still call it, worded as a holiday from build 128 and confirmed in `PetsView`'s own
 * `pet_holiday_confirm` dialog.
 *
 * Placing follows Flash exactly: the room's owner drags the pet in through the object mover, so
 * the pet is placed where it is dropped; anyone else may only drop it where the room allows pets,
 * and the server picks the tile (`PlacePetComposer` with 0,0). A monster plant (type 16) is
 * dragged in at the growth stage its level names, so the ghost looks like the plant will.
 *
 * Where a pet is (`PetData.room`) comes with the list only for a session that announced
 * `pet_inventory_locations`; the list then also holds the pets standing in rooms, and a pet put
 * into a room stays in it. For any other session the list is the inventory alone, every room is
 * `null`, and a pet that leaves the inventory leaves the list, as before build 116.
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
 * `PetsModel.requestPetInventory`: one list at a time. Asked again while one is on its way, that
 * one is marked out of date instead, and `onPetInventory` asks once it lands.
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

/**
 * `HabboInventory.checkCategoryInitilization('pets')`: unless a list has arrived,
 * `PetsModel.requestInitialization` - the list, and what sending a pet to retirement costs.
 */
export const checkPetInventoryInitialization = (send: Send) => {
    if (inventoryStore.getState().petListInitialized) return;

    requestPetInventory(send);
    send(new GetPetRetirementPriceComposer({}));
};

/**
 * `PetsModel._pets2`: a pet the room session has among its pets is in this room, whatever the list
 * says - a room without its texts, which the preview then names "In this room". A monster plant in
 * a room that is not the user's own is handed to `remember`, since it stays there when the user
 * leaves.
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
 * `IncomingMessages.onPetInventory` -> the model's list update (`updatePets2` in build 116's
 * export): a list that went out of date on its way is dropped and asked for again; otherwise pets
 * it no longer holds go, and each pet it names no room for takes the room the session or an earlier
 * look found it in.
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

/**
 * `IncomingMessages.onPetAddedToInventory` -> `PetsModel.addPet`: the pet is added, or replaces
 * the one held under its id, and a list on its way no longer says all there is.
 */
export const onPetAddedToInventory = (pet: InventoryPet) => {
    const { petInventoryRequested, addPet, setPetInventoryRequest } = inventoryStore.getState();

    addPet(pet);

    if (petInventoryRequested) setPetInventoryRequest(true, true);
};

/**
 * `IncomingMessages.onPetRemovedFromInventory`. For a session that announced
 * `pet_inventory_locations` the pet has only left the inventory for a room
 * (`PetsModel.updatePets(petId)`): it is shown in this room at once when the session has it, and
 * the list is asked for again. For any other session the list is the inventory's, so the pet goes
 * (`PetsModel.removePet`, all there was before build 116).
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

/** `PetData.figureString`: the figure the room engine draws a pet from. */
export const getInventoryPetFigureString = (figureData: { typeId: number; paletteId: number; color: string; customParts: number[] }): string => {
    const parts = [ figureData.typeId, figureData.paletteId, figureData.color ];

    for (let index = 0; index < figureData.customParts.length; index += 3) parts.push(figureData.customParts[index + 1], figureData.customParts[index + 2]);

    return parts.join(' ');
};

/**
 * `PetsModel.placePetToRoom`: the room's owner drags it in through the object mover (which hides
 * the inventory until the pet is dropped); anyone else sends the place packet, and only where the
 * room allows pets - but not for a thumb dragged out of the grid (`dragged`, the model's second
 * argument), which places nothing for them, though it answers true. A pet that is in a room
 * already, or on its way to retirement, is not placed. Returns whether anything was started.
 */
export const placeInventoryPetToRoom = (send: Send, petId: number, dragged = false): boolean => {
    const { pets, petRetirementsPending } = inventoryStore.getState();
    const pet = pets.find(held => held.id === petId);

    if (!pet || pet.room || petRetirementsPending.includes(petId)) return false;

    const { isRoomOwner, allowPets } = roomStore.getState();
    const figure = getInventoryPetFigureString(pet.figureData);

    if (isRoomOwner) {
        const posture = getMonsterPlantPosture(pet.figureData.typeId, pet.level);

        // The mover's object id is the pet's own, negated, so it can never be a real room object.
        // The insert's type is the room object's user type, not the pet's own breed id.
        if (!initializeRoomObjectInsert(RoomObjectPlacementSource.INVENTORY, -pet.id, RoomObjectCategoryEnum.Unit, RoomObjectUserType.Pet, figure, undefined, posture)) return false;

        hideInventoryForPlacement();

        return true;
    }

    if (!allowPets) return false;

    if (!dragged) send(new PlacePetComposer({ petId: pet.id, x: 0, y: 0 }));

    return true;
};

/**
 * `PetsModel.unk_fbff8c` (build 116), the place button of a pet that stands in a room: the
 * inventory closes (`closeView`) and the `navigator/goto/<room>` link takes the user there.
 */
export const goToInventoryPetRoom = (send: Send, petId: number) => {
    const room = inventoryStore.getState().pets.find(held => held.id === petId)?.room;

    if (!room) return;

    systemStore.getState().hideWindow('inventory');
    openClientLink(send, `navigator/goto/${room.id}`);
};

/**
 * `PetsModel.unk_a8173e`: the retirement is sent for a pet that may be sent on holiday, which then
 * waits for its answer - the button goes and the pet cannot be placed meanwhile.
 */
const retireInventoryPet = (send: Send, petId: number) => {
    const { pets, petRetirementPrice, petRetirementsPending, setPetRetirementPending } = inventoryStore.getState();

    if (!canRetireInventoryPet(pets.find(held => held.id === petId), petRetirementPrice, petRetirementsPending)) return;

    send(new RetirePetComposer({ petId }));
    setPetRetirementPending(petId, true);
};

/**
 * `PetsView.unk_19da8c` (build 128), the holiday button: the `pet_holiday_confirm` dialog, built
 * for a pet that may be sent - captioned with the holiday title, its `message` the pet's name, then
 * the question, then - only when the holiday costs something - the price (the raw text of
 * `inventory.trading.info.creditvalue` with `%value%` replaced), a blank line between each. Only
 * while none is up: a second press leaves the first as it is, where build 116 replaced its
 * confirmation. The page draws it (`InventoryPetHolidayConfirmView`) and presses this only once its
 * layout has loaded, as Flash builds nothing without it. Returns whether it opened.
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

/** The holiday confirmation's `cancel` and header close (`dispose()`): it goes, and nothing is sent. */
export const closeInventoryPetHolidayConfirm = () => {
    const { petHolidayConfirm, setPetHolidayConfirm } = inventoryStore.getState();

    if (petHolidayConfirm) setPetHolidayConfirm(null);
};

/**
 * The holiday confirmation's `ok`: it goes, then the holiday is sent for its pet if that pet may
 * still be sent (`PetsModel.unk_a8173e`).
 */
export const confirmInventoryPetHoliday = (send: Send) => {
    const { petHolidayConfirm, setPetHolidayConfirm } = inventoryStore.getState();

    if (!petHolidayConfirm) return;

    setPetHolidayConfirm(null);
    retireInventoryPet(send, petHolidayConfirm.petId);
};

/**
 * `PetsModel.unk_75a0db`, the answer to a retirement that was waiting for one: the pet leaves the
 * list - and a list on its way is out of date - or `PetsView.unk_4a82ca` (build 128's wording) says
 * it could not be sent on holiday.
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
