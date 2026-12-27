/**
 * The pets page's filters (location, type, rarity and search term) and the test a pet must pass to
 * be on the grid.
 */
import { PetType } from '@nitrodevco/nitro-api';

import type { InventoryPet } from '#base/context/inventory';

/** The "everything" entry of the type and rarity menus. */
export const INVENTORY_PET_FILTER_ALL = -1;

/** `filter.location`'s entries: any location, the inventory, a room. */
export const INVENTORY_PET_LOCATION_ANYWHERE = 0;
export const INVENTORY_PET_LOCATION_INVENTORY = 1;
export const INVENTORY_PET_LOCATION_ROOM = 2;

/** Each `filter.location` entry's text key and fallback, in the menu's order. */
export const INVENTORY_PET_LOCATION_TEXTS: readonly (readonly [ string, string ])[] = [
    [ 'inventory.placement.option.anywhere', 'Any location' ],
    [ 'inventory.pets.ininventory', 'In inventory' ],
    [ 'inventory.pets.inroom', 'In room' ],
];

/** The inventory and a room are themselves; any other selection is any location. */
export const inventoryPetLocationOf = (selection: number): number => (((selection === INVENTORY_PET_LOCATION_INVENTORY) || (selection === INVENTORY_PET_LOCATION_ROOM)) ? selection : INVENTORY_PET_LOCATION_ANYWHERE);

/** What `passesInventoryPetFilter` reads. */
export interface InventoryPetFilter {
    location: number;
    /** A type id, or `INVENTORY_PET_FILTER_ALL`. */
    typeId: number;
    /** The rarity level picked, or `INVENTORY_PET_FILTER_ALL`; read only while the type is the monster plant (`isRarityFilterEnabled`). */
    rarityLevel: number;
    /** Lower case. */
    searchTerm: string;
}

/** The rarity menu works only while the type picked is the monster plant. */
export const isInventoryPetRarityFilterEnabled = (typeId: number): boolean => typeId === PetType.MONSTERPLANT;

/** The search term has to be in the pet's name or its type's name. */
export const passesInventoryPetFilter = (pet: InventoryPet, filter: InventoryPetFilter, typeLabel: (typeId: number) => string): boolean => {
    if ((filter.location === INVENTORY_PET_LOCATION_INVENTORY) && pet.room) return false;
    if ((filter.location === INVENTORY_PET_LOCATION_ROOM) && !pet.room) return false;
    if ((filter.typeId !== INVENTORY_PET_FILTER_ALL) && (pet.figureData.typeId !== filter.typeId)) return false;
    if (isInventoryPetRarityFilterEnabled(filter.typeId) && (filter.rarityLevel !== INVENTORY_PET_FILTER_ALL) && (pet.rarityLevel !== filter.rarityLevel)) return false;

    if (!filter.searchTerm) return true;

    return pet.name.toLowerCase().includes(filter.searchTerm) || typeLabel(pet.figureData.typeId).toLowerCase().includes(filter.searchTerm);
};
