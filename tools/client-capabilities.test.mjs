/**
 * The features a client names in its hello from Habbo's build 116 on
 * (`nitro-packets/src/ClientCapabilities.ts`) and the packets that change with them: the hello's
 * trailing list, the room dimmer's presets, which carry one more boolean each for a client that
 * announced `room_dimmer_lights` (`RoomDimmerPresetsMessageParser`) and none for any other, and the
 * pet inventory's `PetData`, which names the pet's room for a client that announced
 * `pet_inventory_locations` - in the inventory's packets that carry one (build 128's respect
 * notification reads its `PetData` with `includesRoom: false`), and the room's user packets, which
 * for a client that announced `avatar_collectibles` carry a real user's worn collectibles between
 * two values the client throws away (`UsersMessageParser`) and one more integer per update
 * (`UserUpdateMessageParser`); the user change carries the collectibles for every client. A client
 * that announced build 137's `trax_playlist_machine_id` gets the sound machine's id at the end of
 * its playlist (`PlayListMessageParser`). The packets build 116 added (pet retirement, pet rename, teleport relink) are held to their layouts
 * here too.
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
const { RelinkTeleportComposer } = load(new URL('outgoing/Room/Furniture/RelinkTeleportComposer.ts', packets), external);
const { TeleportRelinkResultMessage } = load(new URL('incoming/Room/Furniture/TeleportRelinkResultMessage.ts', packets), external);
const { PlayListMessage } = load(new URL('incoming/Sound/PlayListMessage.ts', packets), { '@nitrodevco/nitro-api': { ParseArray: (wrapper, parser) => Array.from({ length: wrapper.readInt() }, () => parser(wrapper)) } });
const { UserChangeMessage } = load(new URL('incoming/Room/Engine/UserChangeMessage.ts', packets), external);

/** The room's user parsers switch on nitro-api's enums, so those two come with their values. */
const roomExternal = { '@nitrodevco/nitro-api': { RoomObjectUserType: { None: 0, User: 1, Pet: 2, Bot: 3, RentableBot: 4 }, AvatarActionStateType: { Walk: 'mv', Sit: 'sit', Lay: 'lay' } } };
const { UsersMessage } = load(new URL('incoming/Room/Engine/UsersMessage.ts', packets), roomExternal);
const { UserUpdateMessage } = load(new URL('incoming/Room/Engine/UserUpdateMessage.ts', packets), roomExternal);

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
        readShort: () => take('number'),
        readString: () => take('string'),
        readBoolean: () => take('boolean'),
        get bytesAvailable() {
            return queue.length > 0;
        },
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
    assert.deepEqual(plain(setClientCapabilities([ 'room_dimmer_lights', 'not_a_feature', 'room_dimmer_lights' ])), [ 'room_dimmer_lights' ]);
    assert.equal(hasClientCapability(ClientCapability.RoomDimmerLights), true);
    assert.equal(hasClientCapability(ClientCapability.PrivateMarketplaceOffers), false, 'a ported feature the configuration does not name');

    assert.deepEqual(plain(setClientCapabilities([])), []);
    assert.equal(hasClientCapability(ClientCapability.RoomDimmerLights), false);
});

await test('build 137\'s list announces all six features, in its order: paid_name_change and private_marketplace_offers change no layout and are announced all the same', () => {
    const hosted = [ 'avatar_collectibles', 'paid_name_change', 'pet_inventory_locations', 'private_marketplace_offers', 'room_dimmer_lights', 'trax_playlist_machine_id' ];
    const kept = plain(setClientCapabilities(hosted));

    assert.deepEqual(kept, hosted);
    assert.equal(hasClientCapability(ClientCapability.PaidNameChange), true);
    assert.equal(hasClientCapability(ClientCapability.PrivateMarketplaceOffers), true);
    assert.deepEqual(hello(kept), [ 'WIN63', 'WEB', 0, 0, 6, ...kept ]);

    setClientCapabilities([]);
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

await test('a sound machine\'s list ends on its songs, or on the machine\'s id for a client that announced trax_playlist_machine_id', () => {
    const songs = [ 12000, 2, ...[ 1, 60000, 'One', 'someone' ], ...[ 2, 45000, 'Two', 'someone else' ] ];
    const playList = [ { id: 1, length: 60000, songName: 'One', creator: 'someone' }, { id: 2, length: 45000, songName: 'Two', creator: 'someone else' } ];

    // Read by its being there, as the client does, not by what was announced.
    for (const [ trailing, furniId ] of [ [ [], -1 ], [ [ 41 ], 41 ] ]) {
        const wrapper = wrapperOf([ ...songs, ...trailing ]);

        assert.deepEqual(plain(new PlayListMessage().parse(wrapper)), { synchronizationCount: 12000, playList, furniId });
        assert.equal(wrapper.left(), 0);
    }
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

/**
 * Every packet that carries a `PetData`, with the values around it and where its pets end up -
 * `includesRoom: false` for build 128's respect notification, whose `PetData` never has the room.
 */
const petPackets = [
    { packet: PetInventoryEventMessage, values: pets => [ 1, 0, pets.length, ...pets.flat() ], read: data => [ ...data.fragment.values() ] },
    { packet: PetAddedToInventoryEventMessage, values: pets => [ ...pets[0], true ], read: data => [ data.pet ] },
    { packet: PetReceivedMessage, values: pets => [ false, ...pets[0] ], read: data => [ data.pet ] },
    { packet: PetRespectNotificationEventMessage, values: pets => [ 2, 77, ...pets[0] ], read: data => [ data.petData ], includesRoom: false },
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

    for (const { packet, values, read, includesRoom = true } of petPackets) {
        if (!includesRoom) {
            // No room whatever was announced; one an older server still sends is left unread at the end.
            const without = wrapperOf(values([ petValues(plant) ]));
            const withRoom = wrapperOf(values([ petValues(plant, plantRoom) ]));

            assert.deepEqual(plain(read(new packet().parse(without))), [ { ...plant, room: null } ], packet.name);
            assert.equal(without.left(), 0, packet.name);
            assert.deepEqual(plain(read(new packet().parse(withRoom))), [ { ...plant, room: null } ], packet.name);
            assert.equal(withRoom.left(), 3, packet.name);

            continue;
        }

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

/** What a user wears: an NFT avatar and two sets, one of them numbered, as `Ere` reads them. */
const collectibles = { nftAvatarId: '4411', items: [ { figureSetId: 3501, serialNumber: 12, seriesSize: 500 }, { figureSetId: 3502, serialNumber: 0, seriesSize: 0 } ] };
const collectibleValues = worn => [ worn.nftAvatarId, worn.items.length, ...worn.items.flatMap(item => [ item.figureSetId, item.serialNumber, item.seriesSize ]) ];

/**
 * A room's users as `UsersMessageParser` reads them: a real user, then a pet, which is read as
 * garbage when the user before it ends early or late. `worn` is the user's collectibles for a
 * client that announced `avatar_collectibles`, `undefined` for any other.
 */
const users = worn => [
    2,
    ...[ 7, 'Alice', 'hello', 'hd-180-1.ch-210-66', 3, 4, 5, '0.5', 2, 1 ],
    ...[ 'F', 12, 1, 'Builders', '', 150, true ],
    ...(worn ? [ 'thrown away', ...collectibleValues(worn), 9, 77 ] : [ 9 ]),
    ...[ 21, 'Rex', '', '0 3 FFFFFF', 4, 6, 6, '0.0', 4, 2 ],
    ...[ 0, 7, 'Alice', -1, false, false, false, false, false, false, 3, 'std' ],
];

const alice = { webId: 7, name: 'Alice', motto: 'hello', figure: 'hd-180-1.ch-210-66', objectId: 3, x: 4, y: 5, z: 0.5, bodyRotation: 2, avatarType: 1, gender: 'F', groupId: 12, groupStatus: 1, groupName: 'Builders', swimFigure: '', activityPoints: 150, isModerator: true, badgesRank: 9 };

await test('the users of a server that was told nothing: a real user ends on the badges rank', () => {
    setClientCapabilities([]);

    const wrapper = wrapperOf(users(undefined));
    const avatars = plain(new UsersMessage().parse(wrapper).avatars);

    assert.equal(wrapper.left(), 0);
    assert.deepEqual(avatars[0], { ...alice, collectibles: null, roomGroupStatus: 0 });
    assert.deepEqual([ avatars[1].name, avatars[1].ownerName, avatars[1].petPosture ], [ 'Rex', 'Alice', 'std' ]);
});

await test('the users for a client that announced avatar_collectibles: a string, the collectibles, the badges rank, the standing in the room\'s group', () => {
    setClientCapabilities([ 'avatar_collectibles' ]);

    const wrapper = wrapperOf(users(collectibles));
    const avatars = plain(new UsersMessage().parse(wrapper).avatars);

    assert.equal(wrapper.left(), 0);
    assert.deepEqual(avatars[0], { ...alice, collectibles, roomGroupStatus: 77 });
    assert.deepEqual([ avatars[1].name, avatars[1].ownerName, avatars[1].petPosture ], [ 'Rex', 'Alice', 'std' ]);

    setClientCapabilities([]);
});

/** Two user updates as `UserUpdateMessageParser` reads them, with or without the int after the status. */
const updates = withExtra => [
    2,
    ...[ 3, 4, 5, '0.5', 2, 2, 0, '/mv 5,5,0.5/' ],
    ...(withExtra ? [ 91 ] : []),
    ...[ 4, 6, 6, '0.0', 4, 4, 0, '/sit 1.0 1/' ],
    ...(withExtra ? [ 92 ] : []),
];

const checkUpdates = (data) => {
    assert.deepEqual(data.map(update => [ update.objectId, update.sourceX, update.sourceY, update.sourceZ, update.headRotation, update.bodyRotation ]), [ [ 3, 4, 5, 0.5, 90, 90 ], [ 4, 6, 6, 0, 180, 180 ] ]);
    assert.deepEqual([ data[0].didMove, data[0].targetX, data[0].targetY, data[0].targetZ ], [ true, 5, 5, 0.5 ]);
    assert.deepEqual([ data[1].height, data[1].canStandUp ], [ 1, true ]);
};

await test('the user updates of a server that was told nothing: an entry ends on its status', () => {
    setClientCapabilities([]);

    const wrapper = wrapperOf(updates(false));

    checkUpdates(plain(new UserUpdateMessage().parse(wrapper).updates));
    assert.equal(wrapper.left(), 0);
});

await test('the user updates for a client that announced avatar_collectibles: one more int after the status', () => {
    setClientCapabilities([ 'avatar_collectibles' ]);

    const wrapper = wrapperOf(updates(true));

    checkUpdates(plain(new UserUpdateMessage().parse(wrapper).updates));
    assert.equal(wrapper.left(), 0);

    setClientCapabilities([]);
});

await test('a user change carries the collectibles between the score and the badges rank, whatever was announced', () => {
    const change = [ 3, 'hd-180-1', 'f', 'new motto', 150, ...collectibleValues(collectibles), 9 ];
    const changed = { objectId: 3, figure: 'hd-180-1', gender: 'F', customInfo: 'new motto', achievementScore: 150, collectibles, badgesRank: 9 };

    for (const announced of [ [], [ 'avatar_collectibles' ] ]) {
        setClientCapabilities(announced);

        const wrapper = wrapperOf(change);

        assert.deepEqual(plain(new UserChangeMessage().parse(wrapper)), changed);
        assert.equal(wrapper.left(), 0);
    }

    const bare = wrapperOf([ 3, 'hd-180-1', 'M', '', 0, '', 0, -1 ]);

    assert.deepEqual(plain(new UserChangeMessage().parse(bare)).collectibles, { nftAvatarId: '', items: [] });
    assert.equal(bare.left(), 0);

    setClientCapabilities([]);
});

await test('the teleport relink packets of build 116', () => {
    assert.deepEqual(plain(new RelinkTeleportComposer({ sourceItemId: 40, targetItemId: 41 }).compose()), [ 40, 41 ]);

    assert.deepEqual(plain(new TeleportRelinkResultMessage().parse(wrapperOf([ 0 ]))), { result: 0, success: true });
    assert.deepEqual(plain(new TeleportRelinkResultMessage().parse(wrapperOf([ 1 ]))), { result: 1, success: false });
});
