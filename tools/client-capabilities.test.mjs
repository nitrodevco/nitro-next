/**
 * The features a client names in its hello from Habbo's build 116 on
 * (`nitro-packets/src/ClientCapabilities.ts`) and the packets that change with them: the hello's
 * trailing list, the room dimmer's presets, which carry one more boolean each for a client that
 * announced `room_dimmer_lights` (`RoomDimmerPresetsMessageParser`) and none for any other, and the
 * pet inventory's `PetData`, which names the pet's room for a client that announced
 * `pet_inventory_locations` - in every packet that carries one. The pet packets build 116 added
 * (retirement, rename) are held to their layouts here too.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createLoader } from './load-source.mjs';

const load = createLoader();
const external = { '@nitrodevco/nitro-api': {} };
const packets = new URL('../packages/nitro-packets/src/', import.meta.url);
const { ClientCapability, hasClientCapability, setClientCapabilities } = load(new URL('ClientCapabilities.ts', packets), external);
const { ClientHelloComposer } = load(new URL('outgoing/Handshake/ClientHelloComposer.ts', packets), external);
const { RoomDimmerPresetsMessage } = load(new URL('incoming/Room/Furniture/RoomDimmerPresetsMessage.ts', packets), external);
const { RoomDimmerSavePresetComposer } = load(new URL('outgoing/Room/Furniture/RoomDimmerSavePresetComposer.ts', packets), external);
const { PetInventoryEventMessage } = load(new URL('incoming/Inventory/Pets/PetInventoryEventMessage.ts', packets), external);
const { PetAddedToInventoryEventMessage } = load(new URL('incoming/Inventory/Pets/PetAddedToInventoryEventMessage.ts', packets), external);
const { PetReceivedMessage } = load(new URL('incoming/Inventory/Pets/PetReceivedMessage.ts', packets), external);
const { PetRespectNotificationEventMessage } = load(new URL('incoming/Users/PetRespectNotificationEventMessage.ts', packets), external);
const { PetRetirementPriceMessage } = load(new URL('incoming/Inventory/Pets/PetRetirementPriceMessage.ts', packets), external);
const { PetRetirementResultMessage } = load(new URL('incoming/Inventory/Pets/PetRetirementResultMessage.ts', packets), external);
const { PetRenameResultMessage } = load(new URL('incoming/Room/Pets/PetRenameResultMessage.ts', packets), external);
const { GetPetRetirementPriceComposer } = load(new URL('outgoing/Inventory/Pets/GetPetRetirementPriceComposer.ts', packets), external);
const { RetirePetComposer } = load(new URL('outgoing/Inventory/Pets/RetirePetComposer.ts', packets), external);
const { RenamePetComposer } = load(new URL('outgoing/Room/Pets/RenamePetComposer.ts', packets), external);

/** What a module loaded in its own context handed back, as values of this one. */
const plain = value => JSON.parse(JSON.stringify(value));

/** A wrapper handing back `values` in order, failing the test on a read past them or of another type. */
const wrapperOf = (values) => {
    const queue = [ ...values ];
    const take = (type) => {
        assert.ok(queue.length, `read past the packet (${type})`);

        const value = queue.shift();

        assert.equal(typeof value, type);

        return value;
    };

    return {
        readInt: () => take('number'),
        readString: () => take('string'),
        readBoolean: () => take('boolean'),
        left: () => queue.length,
    };
};

const hello = capabilities => plain(new ClientHelloComposer({ production: 'WIN63', platform: 'WEB', clientPlatform: 0, deviceCategory: 0, capabilities }).compose());

await test('a hello with no features is the four values every earlier client sends', () => {
    assert.deepEqual(hello(undefined), [ 'WIN63', 'WEB', 0, 0 ]);
    assert.deepEqual(hello([]), [ 'WIN63', 'WEB', 0, 0 ]);
});

await test('a hello lists its features after them: the count, then the names', () => {
    assert.deepEqual(hello([ 'room_dimmer_lights' ]), [ 'WIN63', 'WEB', 0, 0, 1, 'room_dimmer_lights' ]);
});

await test('only configured features the port has are announced, once each', () => {
    assert.deepEqual(plain(setClientCapabilities([ 'room_dimmer_lights', 'not_a_feature', 'room_dimmer_lights', ClientCapability.AvatarCollectibles ])), [ 'room_dimmer_lights' ]);
    assert.equal(hasClientCapability(ClientCapability.RoomDimmerLights), true);
    assert.equal(hasClientCapability(ClientCapability.AvatarCollectibles), false);

    assert.deepEqual(plain(setClientCapabilities([])), []);
    assert.equal(hasClientCapability(ClientCapability.RoomDimmerLights), false);
});

/** Two presets, the dimmer on, item 7 - with or without the boolean a preset ends on. */
const presets = withLights => [
    ...[ 2, 1 ],
    ...[ 1, 1, '#0053F7', 150 ],
    ...(withLights ? [ true ] : []),
    ...[ 2, 2, '#000000', 76 ],
    ...(withLights ? [ false ] : []),
    ...[ true, 7 ],
];

await test('the presets of a server that was told nothing: four values each', () => {
    setClientCapabilities([]);

    const wrapper = wrapperOf(presets(false));
    const data = new RoomDimmerPresetsMessage().parse(wrapper);

    assert.equal(wrapper.left(), 0);
    assert.deepEqual(plain(data.presets), [
        { id: 1, type: 1, color: 0x0053F7, light: 150, keepLights: false },
        { id: 2, type: 2, color: 0x000000, light: 76, keepLights: false },
    ]);
    assert.equal(data.isOn, true);
    assert.equal(data.itemId, 7);
});

await test('the presets for a client that announced room_dimmer_lights: the boolean after the brightness', () => {
    setClientCapabilities([ 'room_dimmer_lights' ]);

    const wrapper = wrapperOf(presets(true));
    const data = new RoomDimmerPresetsMessage().parse(wrapper);

    assert.equal(wrapper.left(), 0);
    assert.deepEqual(plain(data.presets.map(preset => preset.keepLights)), [ true, false ]);
    assert.equal(data.isOn, true);
    assert.equal(data.itemId, 7);

    setClientCapabilities([]);
});

await test('saving a preset sends the flag where every earlier client sent false', () => {
    const save = keepLights => plain(new RoomDimmerSavePresetComposer({ presetNumber: 1, effectTypeId: 2, colorHex: '#12AB34', brightness: 200, apply: true, keepLights, objectId: 9 }).compose());

    assert.deepEqual(save(undefined), [ 1, 2, '#12AB34', 200, true, false, 9 ]);
    assert.deepEqual(save(true), [ 1, 2, '#12AB34', 200, true, true, 9 ]);
});

/** A pet as `PetData` reads it: a dog in the inventory, a monster plant in room 31 - with or without where they are. */
const dog = { id: 5, name: 'Rex', figureData: { typeId: 0, paletteId: 3, color: 'FFFFFF', breedId: 3, customParts: [] }, level: 4, rarityLevel: -1 };
const plant = { id: 9, name: 'Fern', figureData: { typeId: 16, paletteId: 0, color: 'ffffff', breedId: 2, customParts: [ 1, 2, 3 ] }, level: 7, rarityLevel: 6 };
const plantRoom = { id: 31, name: 'Greenhouse', description: 'Plants only' };

const petValues = (pet, room) => [
    ...[ pet.id, pet.name ],
    ...[ pet.figureData.typeId, pet.figureData.paletteId, pet.figureData.color, pet.figureData.breedId, pet.figureData.customParts.length / 3, ...pet.figureData.customParts ],
    ...[ pet.level, pet.rarityLevel ],
    ...((room === undefined) ? [] : (room ? [ room.id, room.name, room.description ] : [ -1 ])),
];

/** Every packet that carries a `PetData`, with the values around it and where its pets end up. */
const petPackets = [
    { packet: PetInventoryEventMessage, values: pets => [ 1, 0, pets.length, ...pets.flat() ], read: data => [ ...data.fragment.values() ] },
    { packet: PetAddedToInventoryEventMessage, values: pets => [ ...pets[0], true ], read: data => [ data.pet ] },
    { packet: PetReceivedMessage, values: pets => [ false, ...pets[0] ], read: data => [ data.pet ] },
    { packet: PetRespectNotificationEventMessage, values: pets => [ 2, 77, ...pets[0] ], read: data => [ data.petData ] },
];

await test('the pets of a server that was told nothing end on their rarity level, and are in no room', () => {
    setClientCapabilities([]);

    for (const { packet, values, read } of petPackets) {
        const wrapper = wrapperOf(values([ petValues(dog), petValues(plant) ]));
        const pets = plain(read(new packet().parse(wrapper)));

        assert.equal(wrapper.left(), 0, packet.name);
        assert.deepEqual(pets[0], { ...dog, room: null }, packet.name);
    }
});

await test('the pets for a client that announced pet_inventory_locations: the room id after the rarity level, its texts unless it is -1', () => {
    setClientCapabilities([ 'pet_inventory_locations' ]);

    for (const { packet, values, read } of petPackets) {
        const inInventory = wrapperOf(values([ petValues(dog, null), petValues(plant, plantRoom) ]));
        const pets = plain(read(new packet().parse(inInventory)));

        assert.deepEqual(pets[0], { ...dog, room: null }, packet.name);

        if (packet === PetInventoryEventMessage) {
            assert.equal(inInventory.left(), 0);
            assert.deepEqual(pets[1], { ...plant, room: plantRoom });

            continue;
        }

        const inRoom = wrapperOf(values([ petValues(plant, plantRoom) ]));

        assert.deepEqual(plain(read(new packet().parse(inRoom))), [ { ...plant, room: plantRoom } ], packet.name);
        assert.equal(inRoom.left(), 0, packet.name);
    }

    setClientCapabilities([]);
});

await test('the pet retirement and rename packets of build 116', () => {
    assert.deepEqual(plain(new GetPetRetirementPriceComposer({}).compose()), []);
    assert.deepEqual(plain(new RetirePetComposer({ petId: 5 }).compose()), [ 5 ]);
    assert.deepEqual(plain(new RenamePetComposer({ petId: 5, name: 'Max' }).compose()), [ 5, 'Max' ]);

    assert.deepEqual(plain(new PetRetirementPriceMessage().parse(wrapperOf([ 25 ]))), { credits: 25 });
    assert.deepEqual(plain(new PetRetirementResultMessage().parse(wrapperOf([ 5, true ]))), { petId: 5, success: true });
    assert.deepEqual(plain(new PetRenameResultMessage().parse(wrapperOf([ 5, false ]))), { petId: 5, success: false });
});
