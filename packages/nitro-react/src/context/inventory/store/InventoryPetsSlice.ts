/**
 * The inventory's pets - `inventory/pets/PetsModel` of Habbo's build 128 (unchanged from build 116)
 * and the `PetsGridItem` thumbs its `PetsView` draws: every pet the user owns, which one is
 * selected, and whether the list has arrived (`isListInitialized`, which `HabboInventory` also
 * keeps as the pets category's init flag). The model's methods that read the room or send a packet
 * are `inventoryPetsCommands`, which write what they work out here.
 *
 * - `updatePets` is the model's list update with a complete list (the fragments joined by
 *   `registerInventoryPetsHandlers`): pets gone are removed, the rest replaced in place or added
 *   (`replace` / `add` on its map), so a pet whose thumb is on screen keeps its place.
 * - `addPet` is `PetAddedToInventory`: a pet the list already holds is replaced where it is.
 * - `removePet` is `PetsModel.removePet`.
 * - A pet's `room` (build 116's `PetData.room`) is the server's, for a session that announced
 *   `pet_inventory_locations`; `setPetRoom` writes the model's own guess for a pet standing in the
 *   room the user is in, and `petLocalRooms` keeps that guess for the monster plants left in
 *   somebody else's room (the model's second map).
 * - `petInventoryRequested` / `petInventoryStale` are the model's two request flags: a list is on
 *   its way, and what it will hold is already out of date, so it is asked for again when it lands.
 * - `petRetirementPrice` is what sending a pet on holiday (build 116's retirement, the packets'
 *   name) costs, `null` until the server says; `petRetirementsPending` the pets a holiday was sent
 *   for and not answered, and `petHolidayConfirm` the `pet_holiday_confirm` dialog build 128's
 *   `PetsView` holds while it is up (`unk_1b6b68`) - what it was built to say, which stays as it
 *   was whatever the list does meanwhile.
 * - `petsAllowed` is `updatePetsAllowed`: the room's `allowPets` flag, which is what lets the
 *   preview's place button work. It is written by the room's permission handler, not by a pet
 *   packet.
 *
 * Which pets are new is the unseen item tracker's (`InventoryUnseenSlice`, category 3), which the
 * grid reads for its thumbs; Flash keeps no order for them. Breeding is the room's
 * (`RoomNestBreedingWidget`, `commands/room/roomPetCommands`), not the inventory's.
 */
import { IPetData, IPetDataRoom } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { keepInventorySelection } from './inventorySelection';

/** `PetData`, as the grid and the preview read it. */
export type InventoryPet = IPetData;

/** `PetData.room`: where a pet that is not in the inventory stands. */
export type InventoryPetRoom = IPetDataRoom;

/** The holiday confirmation `PetsView.unk_19da8c` (build 128) builds: for which pet, and the texts it set as it built it. */
export interface InventoryPetHolidayConfirm {
    petId: number;
    /** The frame's caption. */
    caption: string;
    /** `message`'s text: the pet's name, the question and the price. */
    message: string;
}

type State = {
    /** The owned pets in grid order. */
    pets: InventoryPet[];
    /** The selected pet's id, -1 for none. */
    petSelectedId: number;
    /** `isListInitialized`: a complete list has arrived. */
    petListInitialized: boolean;
    /** `updatePetsAllowed`: the room allows pets, so the preview's place button works. */
    petsAllowed: boolean;
    /** The room the model itself saw a monster plant in while that room was not the user's own, by pet id. */
    petLocalRooms: Record<number, InventoryPetRoom>;
    /** `GetPetInventoryComposer` was sent and its list has not arrived. */
    petInventoryRequested: boolean;
    /** The list on its way is out of date already: it is dropped and asked for again. */
    petInventoryStale: boolean;
    /** What retiring a pet costs in credits; `null` until the server has said, which hides the button. */
    petRetirementPrice: number | null;
    /** The pets whose retirement was sent and not answered. */
    petRetirementsPending: number[];
    /** The holiday confirmation that is up, `null` for none. */
    petHolidayConfirm: InventoryPetHolidayConfirm | null;
};

type Actions = {
    /** `PetsModel`'s list update with a complete list, each pet's room already settled, and the rooms it goes on remembering. */
    updatePets: (pets: Map<number, InventoryPet>, petLocalRooms: Record<number, InventoryPetRoom>) => void;
    /** `PetsModel.addPet`: a pet id already held is replaced where it is. */
    addPet: (pet: InventoryPet) => void;
    /** `PetsModel.removePet`. */
    removePet: (petId: number) => void;
    selectPet: (petId: number) => void;
    setPetsAllowed: (allowed: boolean) => void;
    /** The model's own word on where a held pet is, until the next list says. */
    setPetRoom: (petId: number, room: InventoryPetRoom) => void;
    /** Keeps the room a monster plant was seen in for the lists that name none. */
    setPetLocalRoom: (petId: number, room: InventoryPetRoom) => void;
    setPetInventoryRequest: (requested: boolean, stale: boolean) => void;
    setPetRetirementPrice: (credits: number) => void;
    setPetRetirementPending: (petId: number, pending: boolean) => void;
    setPetHolidayConfirm: (confirm: InventoryPetHolidayConfirm | null) => void;
};

/**
 * `PetsModel.unk_20f9e2`: a pet can be sent on holiday once the price is known, while it is in the
 * inventory and no holiday of it is waiting for its answer.
 */
export const canRetireInventoryPet = (pet: InventoryPet | undefined, price: number | null, pending: readonly number[]): boolean => !!pet && (price !== null) && !pet.room && !pending.includes(pet.id);

export const InventoryPetsSliceInitialState: State = {
    pets: [],
    petSelectedId: -1,
    petListInitialized: false,
    petsAllowed: false,
    petLocalRooms: {},
    petInventoryRequested: false,
    petInventoryStale: false,
    petRetirementPrice: null,
    petRetirementsPending: [],
    petHolidayConfirm: null,
};

export type InventoryPetsSlice = State & Actions;

/** `rooms` without the pets `dropped` names; the same object when it held none of them. */
const withoutLocalRooms = (rooms: Record<number, InventoryPetRoom>, dropped: readonly number[]) => {
    if (!dropped.some(petId => petId in rooms)) return rooms;

    const kept = { ...rooms };

    for (const petId of dropped) delete kept[petId];

    return kept;
};

export const createInventoryPetsSlice: StateCreator<InventoryPetsSlice, [], [], InventoryPetsSlice> = set => ({
    ...InventoryPetsSliceInitialState,
    updatePets: (incoming, petLocalRooms) => set((x) => {
        const held = new Set(x.pets.map(pet => pet.id));
        const pets = [
            ...x.pets.filter(pet => incoming.has(pet.id)).map(pet => incoming.get(pet.id) ?? pet),
            ...[ ...incoming.values() ].filter(pet => !held.has(pet.id)),
        ];

        return { pets, petSelectedId: keepInventorySelection(pets, x.petSelectedId), petListInitialized: true, petLocalRooms };
    }),
    addPet: pet => set((x) => {
        const pets = x.pets.some(held => held.id === pet.id) ? x.pets.map(held => ((held.id === pet.id) ? pet : held)) : [ ...x.pets, pet ];

        return { pets, petSelectedId: keepInventorySelection(pets, x.petSelectedId), petLocalRooms: withoutLocalRooms(x.petLocalRooms, [ pet.id ]) };
    }),
    removePet: petId => set((x) => {
        const petLocalRooms = withoutLocalRooms(x.petLocalRooms, [ petId ]);

        if (!x.pets.some(pet => pet.id === petId)) return (petLocalRooms === x.petLocalRooms) ? x : { petLocalRooms };

        const pets = x.pets.filter(pet => pet.id !== petId);

        return { pets, petSelectedId: keepInventorySelection(pets, x.petSelectedId), petLocalRooms };
    }),
    selectPet: petSelectedId => set({ petSelectedId }),
    setPetsAllowed: petsAllowed => set({ petsAllowed }),
    setPetRoom: (petId, room) => set(x => ({ pets: x.pets.map(pet => ((pet.id === petId) ? { ...pet, room } : pet)) })),
    setPetLocalRoom: (petId, room) => set(x => ({ petLocalRooms: { ...x.petLocalRooms, [petId]: room } })),
    setPetInventoryRequest: (petInventoryRequested, petInventoryStale) => set({ petInventoryRequested, petInventoryStale }),
    setPetRetirementPrice: petRetirementPrice => set({ petRetirementPrice }),
    setPetRetirementPending: (petId, pending) => set((x) => {
        const others = x.petRetirementsPending.filter(held => held !== petId);

        return { petRetirementsPending: pending ? [ ...others, petId ] : others };
    }),
    setPetHolidayConfirm: petHolidayConfirm => set({ petHolidayConfirm }),
});
