/**
 * The pets page's filters as build 128's `inventory/pets/PetsView.passesFilter` has them, with its
 * new `filter.location`: any location, in the inventory (no room) or in a room.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { InventoryPet } from '../src/context/inventory/store/InventoryPetsSlice';
import { INVENTORY_PET_FILTER_ALL, INVENTORY_PET_LOCATION_ANYWHERE, INVENTORY_PET_LOCATION_INVENTORY, INVENTORY_PET_LOCATION_ROOM, INVENTORY_PET_LOCATION_TEXTS, InventoryPetFilter, inventoryPetLocationOf, passesInventoryPetFilter } from '../src/views/inventory/inventoryPetsFilter';

const MONSTERPLANT = 16;
const greenhouse = { id: 31, name: 'Greenhouse', description: '' };

const pet = (id: number, name: string, typeId: number, extra: Partial<InventoryPet> = {}): InventoryPet => ({
    id,
    name,
    figureData: { typeId, paletteId: 0, color: 'ffffff', breedId: 0, customParts: [] },
    level: 1,
    rarityLevel: -1,
    room: null,
    ...extra,
});

const dog = pet(1, 'Rex', 0);
const cat = pet(2, 'Tom', 1, { room: greenhouse });
const fern = pet(3, 'Fern', MONSTERPLANT, { rarityLevel: 6, room: greenhouse });
const ivy = pet(4, 'Ivy', MONSTERPLANT, { rarityLevel: 2 });
const pets = [ dog, cat, fern, ivy ];

const typeLabel = (typeId: number) => ({ 0: 'Dog', 1: 'Cat', [MONSTERPLANT]: 'Monster plant' } as Record<number, string>)[typeId] ?? '';
const everything: InventoryPetFilter = { location: INVENTORY_PET_LOCATION_ANYWHERE, typeId: INVENTORY_PET_FILTER_ALL, rarityLevel: INVENTORY_PET_FILTER_ALL, searchTerm: '' };
const shown = (filter: Partial<InventoryPetFilter>) => pets.filter(held => passesInventoryPetFilter(held, { ...everything, ...filter }, typeLabel)).map(held => held.name);

void test('the location menu: any location, in the inventory, in a room - its texts in that order', () => {
    assert.deepEqual(INVENTORY_PET_LOCATION_TEXTS.map(([ key ]) => key), [ 'inventory.placement.option.anywhere', 'inventory.pets.ininventory', 'inventory.pets.inroom' ]);
    assert.deepEqual(INVENTORY_PET_LOCATION_TEXTS.map(([ , text ]) => text), [ 'Any location', 'In inventory', 'In room' ]);
});

void test('any location shows every pet; the inventory those in no room; a room those in one', () => {
    assert.deepEqual(shown({ location: INVENTORY_PET_LOCATION_ANYWHERE }), [ 'Rex', 'Tom', 'Fern', 'Ivy' ]);
    assert.deepEqual(shown({ location: INVENTORY_PET_LOCATION_INVENTORY }), [ 'Rex', 'Ivy' ]);
    assert.deepEqual(shown({ location: INVENTORY_PET_LOCATION_ROOM }), [ 'Tom', 'Fern' ]);
});

void test('a selection other than the inventory or a room is any location', () => {
    assert.equal(inventoryPetLocationOf(1), INVENTORY_PET_LOCATION_INVENTORY);
    assert.equal(inventoryPetLocationOf(2), INVENTORY_PET_LOCATION_ROOM);
    assert.equal(inventoryPetLocationOf(0), INVENTORY_PET_LOCATION_ANYWHERE);
    assert.equal(inventoryPetLocationOf(-1), INVENTORY_PET_LOCATION_ANYWHERE);
    assert.equal(inventoryPetLocationOf(3), INVENTORY_PET_LOCATION_ANYWHERE);
});

void test('the location narrows what the type, the rarity and the search term leave', () => {
    assert.deepEqual(shown({ location: INVENTORY_PET_LOCATION_ROOM, typeId: MONSTERPLANT }), [ 'Fern' ]);
    assert.deepEqual(shown({ location: INVENTORY_PET_LOCATION_INVENTORY, typeId: MONSTERPLANT, rarityLevel: 2 }), [ 'Ivy' ]);
    assert.deepEqual(shown({ location: INVENTORY_PET_LOCATION_INVENTORY, typeId: MONSTERPLANT, rarityLevel: 6 }), []);
    assert.deepEqual(shown({ location: INVENTORY_PET_LOCATION_ROOM, searchTerm: 'monster' }), [ 'Fern' ]);
    assert.deepEqual(shown({ location: INVENTORY_PET_LOCATION_INVENTORY, searchTerm: 're' }), [ 'Rex' ]);
});

void test('the rarity counts only while the type is the monster plant', () => {
    assert.deepEqual(shown({ rarityLevel: 6 }), [ 'Rex', 'Tom', 'Fern', 'Ivy' ]);
    assert.deepEqual(shown({ typeId: MONSTERPLANT, rarityLevel: 6 }), [ 'Fern' ]);
});
