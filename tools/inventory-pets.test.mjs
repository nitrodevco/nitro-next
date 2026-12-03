/**
 * The inventory's pets as Habbo's build 128 has them (`inventory/pets/PetsModel`, unchanged from
 * build 116): one list request at a time, where a pet is - the server's word for a session that
 * announced `pet_inventory_locations`, the model's own for a pet the room session has - and a pet's
 * holiday (build 116's retirement), confirmed in `PetsView`'s `pet_holiday_confirm`. Without the
 * feature the list is the inventory alone, as before build 116.
 *
 * Runs the real slice and command modules with the room, the dialogs and the packets stubbed.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { loadModule } from './load-source.mjs';

const load = (path, dependencies = {}) => loadModule(readFileSync(new URL(`../packages/${path}.ts`, import.meta.url), 'utf8'), (name) => {
    assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);

    return dependencies[name];
}, { Math, Array, Object, Number, Map, Set });

/** What a module loaded in its own context handed back, as values of this one. */
const plain = value => JSON.parse(JSON.stringify(value));

const MONSTERPLANT = 16;
const pet = (id, extra = {}) => ({ id, name: `pet${id}`, figureData: { typeId: 0, paletteId: 0, color: 'ffffff', breedId: 0, customParts: [] }, level: 1, rarityLevel: -1, room: null, ...extra });
const plant = (id, extra = {}) => pet(id, { figureData: { typeId: MONSTERPLANT, paletteId: 0, color: 'ffffff', breedId: 0, customParts: [] }, ...extra });
const list = (...pets) => new Map(pets.map(held => [ held.id, held ]));

/** An inventory store on the real slice, and the commands over it with a room and a server to talk to. */
const world = ({ locations = false } = {}) => {
    const selection = load('nitro-react/src/context/inventory/store/inventorySelection');
    const slice = load('nitro-react/src/context/inventory/store/InventoryPetsSlice', { zustand: {}, '@nitrodevco/nitro-packets': {}, './inventorySelection': selection });
    const state = {};
    const set = update => Object.assign(state, (typeof update === 'function') ? update(state) : update);

    Object.assign(state, slice.createInventoryPetsSlice(set));

    const log = { sent: [], alerts: [], hidden: [], links: [] };
    const room = { current: undefined, isRoomOwner: false, allowPets: false, petIds: [] };
    const composer = name => class {
        constructor(params) {
            this.name = name;
            this.params = params;
        }
    };

    const commands = load('nitro-react/src/commands/inventory/inventoryPetsCommands', {
        '@nitrodevco/nitro-api': { PetType: { MONSTERPLANT }, RoomObjectCategoryEnum: { Unit: 100 }, RoomObjectPlacementSource: { INVENTORY: 'inventory' }, RoomObjectUserType: { Pet: 2 } },
        '@nitrodevco/nitro-packets': {
            ClientCapability: { PetInventoryLocations: 'pet_inventory_locations' },
            hasClientCapability: name => locations && (name === 'pet_inventory_locations'),
            GetPetInventoryComposer: composer('GetPetInventory'),
            GetPetRetirementPriceComposer: composer('GetPetRetirementPrice'),
            PlacePetComposer: composer('PlacePet'),
            RetirePetComposer: composer('RetirePet'),
        },
        '#base/context/inventory': { canRetireInventoryPet: slice.canRetireInventoryPet, inventoryStore: { getState: () => state } },
        '#base/context/room': {
            getRoom: () => room.current,
            roomStore: { getState: () => ({ isRoomOwner: room.isRoomOwner, allowPets: room.allowPets, getUserByWebId: (id, type) => ((type === 2) && room.petIds.includes(id) ? { webID: id } : undefined) }) },
        },
        '#base/context/system': {
            translate: (key, fallback) => fallback,
            systemStore: {
                getState: () => ({
                    hideWindow: name => log.hidden.push(name),
                    showAlert: (title, message) => log.alerts.push({ title, message }),
                }),
            },
        },
        '#base/utils': { getMonsterPlantPosture: () => undefined },
        '../catalog/catalogPlacementCommands': { initializeRoomObjectInsert: () => true },
        '../system/clientLinkCommands': { openClientLink: (send, link) => log.links.push(link) },
        './inventoryCommands': { hideInventoryForPlacement: () => log.hidden.push('placement') },
    });

    const send = packet => log.sent.push(packet.params.petId === undefined ? packet.name : `${packet.name}:${packet.params.petId}`);

    return { state, log, room, commands, send };
};

await test('opening the page asks for the list and the retirement price, once', () => {
    const { state, log, commands, send } = world();

    commands.checkPetInventoryInitialization(send);
    assert.deepEqual(log.sent, [ 'GetPetInventory', 'GetPetRetirementPrice' ]);

    commands.onPetInventory(send, list(pet(1)));
    assert.equal(state.petListInitialized, true);

    commands.checkPetInventoryInitialization(send);
    assert.equal(log.sent.length, 2);
});

await test('a list asked for while one is on its way: that one is dropped and asked for again', () => {
    const { state, log, commands, send } = world();

    commands.requestPetInventory(send);
    commands.requestPetInventory(send);
    assert.deepEqual(log.sent, [ 'GetPetInventory' ]);

    commands.onPetInventory(send, list(pet(1)));
    assert.deepEqual(log.sent, [ 'GetPetInventory', 'GetPetInventory' ]);
    assert.equal(state.petListInitialized, false);
    assert.deepEqual(plain(state.pets), []);

    commands.onPetInventory(send, list(pet(1), pet(2)));
    assert.deepEqual(plain(state.pets.map(held => held.id)), [ 1, 2 ]);
    assert.equal(state.petInventoryRequested, false);
});

await test('a list replaces the pets it names where they are, adds new ones and drops the rest', () => {
    const { state, commands, send } = world();

    commands.onPetInventory(send, list(pet(1), pet(2), pet(3)));
    state.selectPet(2);
    commands.onPetInventory(send, list(pet(4), pet(3, { name: 'renamed' }), pet(1)));

    assert.deepEqual(plain(state.pets.map(held => held.id)), [ 1, 3, 4 ]);
    assert.equal(state.pets[1].name, 'renamed');
    assert.equal(state.petSelectedId, 1);
});

await test('a pet added while a list is on its way replaces the one held and makes that list stale', () => {
    const { state, log, commands, send } = world();

    commands.onPetInventory(send, list(pet(1)));
    commands.requestPetInventory(send);
    commands.onPetAddedToInventory(pet(1, { name: 'again' }));
    commands.onPetAddedToInventory(pet(2));

    assert.deepEqual(plain(state.pets.map(held => held.name)), [ 'again', 'pet2' ]);
    assert.equal(state.petInventoryStale, true);

    commands.onPetInventory(send, list(pet(1)));
    assert.deepEqual(log.sent, [ 'GetPetInventory', 'GetPetInventory' ]);
    assert.deepEqual(plain(state.pets.map(held => held.id)), [ 1, 2 ]);
});

await test('without the feature a pet that leaves the inventory leaves the list, and no pet has a room', () => {
    const { state, log, room, commands, send } = world();

    room.current = { roomId: 7 };
    room.petIds = [ 1, 2 ];
    commands.onPetInventory(send, list(pet(1), pet(2)));
    assert.deepEqual(plain(state.pets.map(held => held.room)), [ null, null ]);

    commands.onPetRemovedFromInventory(send, 1);
    assert.deepEqual(plain(state.pets.map(held => held.id)), [ 2 ]);
    assert.deepEqual(log.sent, []);
});

await test('with the feature a pet placed in this room stays, named in this room, and the list is asked for', () => {
    const { state, log, room, commands, send } = world({ locations: true });

    commands.onPetInventory(send, list(pet(1), pet(2)));
    room.current = { roomId: 7 };
    room.petIds = [ 1 ];
    commands.onPetRemovedFromInventory(send, 1);

    assert.deepEqual(plain(state.pets.map(held => held.room)), [ { id: 7, name: '', description: '' }, null ]);
    assert.deepEqual(log.sent, [ 'GetPetInventory' ]);

    // The pet the session does not have yet is only asked about.
    commands.onPetInventory(send, list(pet(1), pet(2)));
    commands.onPetRemovedFromInventory(send, 2);
    assert.equal(state.pets[1].room, null);
});

await test('with the feature the list names the rooms; a pet it names none for takes the session\'s', () => {
    const { state, room, commands, send } = world({ locations: true });
    const elsewhere = { id: 31, name: 'Greenhouse', description: '' };

    room.current = { roomId: 7 };
    room.petIds = [ 2 ];
    commands.onPetInventory(send, list(pet(1, { room: elsewhere }), pet(2), pet(3)));

    assert.deepEqual(plain(state.pets.map(held => held.room)), [ elsewhere, { id: 7, name: '', description: '' }, null ]);
    assert.deepEqual(plain(state.petLocalRooms), {});
});

await test('a monster plant seen in somebody else\'s room is still there after leaving, until the list says where it is', () => {
    const { state, room, commands, send } = world({ locations: true });

    room.current = { roomId: 7 };
    room.petIds = [ 1, 2 ];
    commands.onPetInventory(send, list(plant(1), pet(2)));
    assert.deepEqual(plain(state.petLocalRooms), { 1: { id: 7, name: '', description: '' } });

    room.current = undefined;
    room.petIds = [];
    commands.onPetInventory(send, list(plant(1), pet(2)));
    assert.deepEqual(plain(state.pets.map(held => held.room)), [ { id: 7, name: '', description: '' }, null ]);

    commands.onPetInventory(send, list(plant(1, { room: { id: 7, name: 'Garden', description: '' } }), pet(2)));
    assert.deepEqual(plain(state.petLocalRooms), {});

    // In the user's own room nothing is remembered.
    room.current = { roomId: 8 };
    room.isRoomOwner = true;
    room.petIds = [ 1 ];
    commands.onPetInventory(send, list(plant(1), pet(2)));
    assert.deepEqual(plain(state.petLocalRooms), {});
    assert.equal(state.pets[0].room.id, 8);
});

await test('a pet in a room is not placed: its button goes there instead', () => {
    const { log, room, commands, send } = world({ locations: true });

    room.current = { roomId: 7 };
    room.allowPets = true;
    commands.onPetInventory(send, list(pet(1, { room: { id: 31, name: 'Greenhouse', description: '' } }), pet(2)));

    assert.equal(commands.placeInventoryPetToRoom(send, 1), false);
    assert.equal(commands.placeInventoryPetToRoom(send, 2), true);
    assert.deepEqual(log.sent, [ 'PlacePet:2' ]);

    commands.goToInventoryPetRoom(send, 2);
    assert.deepEqual(log.links, []);

    commands.goToInventoryPetRoom(send, 1);
    assert.deepEqual(log.hidden, [ 'inventory' ]);
    assert.deepEqual(log.links, [ 'navigator/goto/31' ]);
});

await test('a thumb dragged out of the grid places nothing for anyone but the room\'s owner', () => {
    const { log, room, commands, send } = world();

    room.current = { roomId: 7 };
    room.allowPets = true;
    commands.onPetInventory(send, list(pet(1)));

    assert.equal(commands.placeInventoryPetToRoom(send, 1, true), true);
    assert.deepEqual(log.sent, []);

    assert.equal(commands.placeInventoryPetToRoom(send, 1), true);
    assert.deepEqual(log.sent, [ 'PlacePet:1' ]);
});

await test('a holiday is offered once its price is known, asked about in pet_holiday_confirm, sent once and answered', () => {
    const { state, log, room, commands, send } = world();
    const canRetire = id => load('nitro-react/src/context/inventory/store/InventoryPetsSlice', { zustand: {}, '@nitrodevco/nitro-packets': {}, './inventorySelection': {} })
        .canRetireInventoryPet(state.pets.find(held => held.id === id), state.petRetirementPrice, state.petRetirementsPending);

    commands.onPetInventory(send, list(pet(1), pet(2)));
    assert.equal(canRetire(1), false);

    assert.equal(commands.askToRetireInventoryPet(1), false);
    assert.equal(state.petHolidayConfirm, null);

    state.setPetRetirementPrice(0);
    assert.equal(canRetire(1), true);
    assert.equal(commands.askToRetireInventoryPet(1), true);
    assert.deepEqual(plain(state.petHolidayConfirm), { petId: 1, caption: 'Send your pet to holiday?', message: 'pet1\n\nSend this pet on holiday permanently?' });

    // One is up: another press - for this pet or another - leaves it as it was built.
    state.setPetRetirementPrice(25);
    assert.equal(commands.askToRetireInventoryPet(2), false);
    assert.equal(state.petHolidayConfirm.petId, 1);
    assert.equal(state.petHolidayConfirm.message, 'pet1\n\nSend this pet on holiday permanently?');

    // Cancel and the header close send nothing.
    commands.closeInventoryPetHolidayConfirm();
    assert.equal(state.petHolidayConfirm, null);
    assert.deepEqual(log.sent, []);

    commands.askToRetireInventoryPet(1);
    assert.equal(state.petHolidayConfirm.message, 'pet1\n\nSend this pet on holiday permanently?\n\n25 credits');

    commands.confirmInventoryPetHoliday(send);
    commands.confirmInventoryPetHoliday(send);
    assert.equal(state.petHolidayConfirm, null);
    assert.deepEqual(log.sent, [ 'RetirePet:1' ]);
    assert.equal(canRetire(1), false);

    // Waiting for its answer, it is neither offered again nor placed.
    assert.equal(commands.askToRetireInventoryPet(1), false);
    room.allowPets = true;
    assert.equal(commands.placeInventoryPetToRoom(send, 1), false);

    commands.onPetRetirementResult(1, false);
    assert.deepEqual(log.alerts, [ { title: 'Send your pet to holiday?', message: 'Your pet could not be sent on holiday.' } ]);
    assert.deepEqual(plain(state.pets.map(held => held.id)), [ 1, 2 ]);
    assert.equal(canRetire(1), true);

    // An answer nothing waits for is not acted on.
    commands.onPetRetirementResult(2, true);
    assert.deepEqual(plain(state.pets.map(held => held.id)), [ 1, 2 ]);

    // A confirmation whose pet has gone meanwhile sends nothing.
    commands.askToRetireInventoryPet(2);
    commands.onPetInventory(send, list(pet(1)));
    commands.confirmInventoryPetHoliday(send);
    assert.deepEqual(log.sent, [ 'RetirePet:1' ]);

    commands.askToRetireInventoryPet(1);
    commands.confirmInventoryPetHoliday(send);
    commands.requestPetInventory(send);
    commands.onPetRetirementResult(1, true);
    assert.deepEqual(plain(state.pets.map(held => held.id)), []);
    assert.equal(state.petInventoryStale, true);
    assert.equal(log.alerts.length, 1);
});
