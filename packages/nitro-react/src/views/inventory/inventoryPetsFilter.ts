/**
 * The pets page's filters - build 128's `inventory/pets/PetsView`: `filter.location` (new in build
 * 128), `filter.options` (the type), `filter.rarity` and the `filter` box's search term, and
 * `passesFilter`, which a pet must pass to be on the grid.
 */
import { PetType } from '@nitrodevco/nitro-api';

import type { InventoryPet } from '#base/context/inventory';

/** `filter.options` / `filter.rarity`'s "everything" entry (`obf_K2n`). */
export const INVENTORY_PET_FILTER_ALL = -1;

/** `filter.location`'s entries, by its selection (`obf_v1A2`): any location, the inventory, a room. */
export const INVENTORY_PET_LOCATION_ANYWHERE = 0;
export const INVENTORY_PET_LOCATION_INVENTORY = 1;
export const INVENTORY_PET_LOCATION_ROOM = 2;

/** `init`'s `filter.location.populate`: each entry's text key and its fallback, in the menu's order. */
export const INVENTORY_PET_LOCATION_TEXTS: readonly (readonly [ string, string ])[] = [
    [ 'inventory.placement.option.anywhere', 'Any location' ],
    [ 'inventory.pets.ininventory', 'In inventory' ],
    [ 'inventory.pets.inroom', 'In room' ],
];

/** `WE_SELECTED` on `filter.location`: the inventory and a room are themselves, anything else any location. */
export const inventoryPetLocationOf = (selection: number): number => (((selection === INVENTORY_PET_LOCATION_INVENTORY) || (selection === INVENTORY_PET_LOCATION_ROOM)) ? selection : INVENTORY_PET_LOCATION_ANYWHERE);

/** What `passesFilter` reads off the view. */
export interface InventoryPetFilter {
    /** `obf_v1A2`. */
    location: number;
    /** `obf_v1A`: a type id, or `INVENTORY_PET_FILTER_ALL`. */
    typeId: number;
    /** The rarity level picked, or `INVENTORY_PET_FILTER_ALL`; read only while the type is the monster plant (`isRarityFilterEnabled`). */
    rarityLevel: number;
    /** `getSearchTerm`, lower case. */
    searchTerm: string;
}

/** `isRarityFilterEnabled`: the rarity menu works only while the type picked is the monster plant. */
export const isInventoryPetRarityFilterEnabled = (typeId: number): boolean => typeId === PetType.MONSTERPLANT;

/**
 * `passesFilter`: a pet in a room is left out while the location is the inventory, a pet in the
 * inventory while it is a room; then the type, the rarity while it is enabled, and the search term,
 * which the name or the type's name (`typeLabel`) has to contain.
 */
export const passesInventoryPetFilter = (pet: InventoryPet, filter: InventoryPetFilter, typeLabel: (typeId: number) => string): boolean => {
    if ((filter.location === INVENTORY_PET_LOCATION_INVENTORY) && pet.room) return false;
    if ((filter.location === INVENTORY_PET_LOCATION_ROOM) && !pet.room) return false;
    if ((filter.typeId !== INVENTORY_PET_FILTER_ALL) && (pet.figureData.typeId !== filter.typeId)) return false;
    if (isInventoryPetRarityFilterEnabled(filter.typeId) && (filter.rarityLevel !== INVENTORY_PET_FILTER_ALL) && (pet.rarityLevel !== filter.rarityLevel)) return false;

    if (!filter.searchTerm) return true;

    return pet.name.toLowerCase().includes(filter.searchTerm) || typeLabel(pet.figureData.typeId).toLowerCase().includes(filter.searchTerm);
};
