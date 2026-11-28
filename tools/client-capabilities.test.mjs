/**
 * The features a client names in its hello from Habbo's build 116 on
 * (`nitro-packets/src/ClientCapabilities.ts`) and the packets that change with them: the hello's
 * trailing list, and the room dimmer's presets, which carry one more boolean each for a client that
 * announced `room_dimmer_lights` (`RoomDimmerPresetsMessageParser`) and none for any other.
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
