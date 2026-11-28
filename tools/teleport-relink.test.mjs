/**
 * The teleport relink of Habbo's build 116 (`UnknownClass_0f9d2a`, `InfoStandWidget.unk_c24306`):
 * which furni it takes and how the dialog lists them (`utils/teleportRelink.ts`), and the dialog's
 * life over the real slice and commands - one at a time, a pick only while it is not waiting, the
 * check again before sending, the wait, and the alert it ends on.
 *
 * Runs the real modules with the room, the dialogs and the packet stubbed.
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

const OWNER_ID = 'furniture_owner_id';
const TYPE_ID = 'furniture_type_id';
const FLOOR = 10;
const ME = 7;

const api = { RoomObjectVariableEnum: { FurnitureOwnerId: OWNER_ID, FurnitureTypeId: TYPE_ID }, RoomObjectCategoryEnum: { Floor: FLOOR } };
const utils = load('nitro-react/src/utils/teleportRelink', { '@nitrodevco/nitro-api': api });

/** Furnidata: a teleport that may be relinked, one with no name of its own, one that may not, a chair. */
const FLOOR_ITEMS = {
    1: { localizedName: 'Teleport', className: 'teleport_door', canRelink: true },
    2: { localizedName: '', className: 'teleport_booth', canRelink: true },
    3: { localizedName: 'Old Teleport', className: 'teleport_old', canRelink: false },
    4: { localizedName: 'Chair', className: 'chair', canRelink: false },
};

const object = (id, typeId, ownerId, x = 0, y = 0) => ({ id, location: { x, y, z: 0 }, model: { getValue: key => ({ [OWNER_ID]: ownerId, [TYPE_ID]: typeId })[key] } });

await test('a furni is relinked by its owner when its furnidata says canrelink, under its name or else its class', () => {
    assert.equal(utils.relinkableTeleportName(object(40, 1, ME), ME, FLOOR_ITEMS), 'Teleport');
    assert.equal(utils.relinkableTeleportName(object(41, 2, ME), ME, FLOOR_ITEMS), 'teleport_booth');
    assert.equal(utils.relinkableTeleportName(object(42, 3, ME), ME, FLOOR_ITEMS), null);
    assert.equal(utils.relinkableTeleportName(object(43, 1, 8), ME, FLOOR_ITEMS), null);
    assert.equal(utils.relinkableTeleportName(object(44, 99, ME), ME, FLOOR_ITEMS), null);
    assert.equal(utils.relinkableTeleportName(undefined, ME, FLOOR_ITEMS), null);
});

await test('the menu lists the user\'s other teleports in the room\'s order, each with its tile and id', () => {
    const objects = [ object(40, 1, ME, 2, 3), object(45, 4, ME, 1, 1), object(41, 2, ME, 5, 6), object(43, 1, 8, 7, 7), object(46, 1, ME, 9, 0) ];

    assert.deepEqual(plain(utils.teleportRelinkTargets(objects, 40, ME, FLOOR_ITEMS)), [
        { id: 41, label: 'teleport_booth (5, 6) #41' },
        { id: 46, label: 'Teleport (9, 0) #46' },
    ]);
    assert.deepEqual(plain(utils.teleportRelinkTargets(objects, 46, ME, FLOOR_ITEMS)).map(target => target.id), [ 40, 41 ]);
    assert.deepEqual(plain(utils.teleportRelinkTargets([ object(40, 1, ME) ], 40, ME, FLOOR_ITEMS)), []);
});

/** A room store on the real slice, and the commands over it with a room and a server to talk to. */
const world = (objects) => {
    const slice = load('nitro-react/src/context/room/store/RoomTeleportRelinkSlice', { zustand: {}, '#base/utils': utils });
    const state = {};
    const set = update => Object.assign(state, (typeof update === 'function') ? update(state) : update);

    Object.assign(state, slice.createRoomTeleportRelinkSlice(set));

    const log = { sent: [], alerts: [] };
    const room = {
        objects: [ ...objects ],
        getRoomObject: (id, category) => ((category === FLOOR) ? room.objects.find(entry => entry.id === id) : undefined),
        getRoomObjectsForCategory: category => ((category === FLOOR) ? room.objects : []),
    };

    const commands = load('nitro-react/src/commands/room/roomTeleportRelinkCommands', {
        '@nitrodevco/nitro-api': api,
        '@nitrodevco/nitro-packets': { RelinkTeleportComposer: class {
            constructor(params) {
                this.params = params;
            }
        } },
        '#base/context/communication': {},
        '#base/context/room': { getRoom: () => room, roomStore: { getState: () => state } },
        '#base/context/system': {
            systemStore: { getState: () => ({ floorItems: FLOOR_ITEMS, showAlert: (title, message) => log.alerts.push([ title, message ]) }) },
            translate: (key, fallback) => fallback,
        },
        '#base/context/user': { userStore: { getState: () => ({ userId: ME }) } },
        '#base/utils': utils,
    });

    return { state, log, room, commands, send: packet => log.sent.push(plain(packet.params)) };
};

const ROOM = [ object(40, 1, ME, 2, 3), object(41, 2, ME, 5, 6), object(42, 3, ME, 4, 4), object(43, 1, 8, 7, 7), object(46, 1, ME, 9, 0) ];

await test('the button opens the dialog on a teleport of the user\'s, on its "select" entry, and only one at a time', () => {
    const { state, commands } = world(ROOM);

    commands.openTeleportRelink(43);
    commands.openTeleportRelink(42);
    assert.equal(state.teleportRelink, undefined);

    commands.openTeleportRelink(40);
    assert.deepEqual(plain(state.teleportRelink), { sourceId: 40, targets: [ { id: 41, label: 'teleport_booth (5, 6) #41' }, { id: 46, label: 'Teleport (9, 0) #46' } ], selection: 0, pending: false });

    commands.openTeleportRelink(46);
    assert.equal(state.teleportRelink.sourceId, 40);
});

await test('nothing is sent from the "select" entry; a chosen teleport is, and the dialog waits', () => {
    const { state, log, commands, send } = world(ROOM);

    commands.openTeleportRelink(40);
    commands.submitTeleportRelink(send);
    assert.deepEqual(log.sent, []);
    assert.equal(state.teleportRelink.pending, false);

    state.selectTeleportRelinkTarget(2);
    commands.submitTeleportRelink(send);
    assert.deepEqual(log.sent, [ { sourceItemId: 40, targetItemId: 46 } ]);
    assert.equal(state.teleportRelink.pending, true);

    // While it waits: no other pick, no second request.
    state.selectTeleportRelinkTarget(1);
    commands.submitTeleportRelink(send);
    assert.equal(state.teleportRelink.selection, 2);
    assert.equal(log.sent.length, 1);
});

await test('the answer closes the dialog on the alert saying how it went', () => {
    for (const [ success, message ] of [ [ true, 'Teleports linked.' ], [ false, 'The teleports could not be linked.' ] ]) {
        const { state, log, commands, send } = world(ROOM);

        commands.openTeleportRelink(40);
        state.selectTeleportRelinkTarget(1);
        commands.submitTeleportRelink(send);
        commands.onTeleportRelinkResult(success);

        assert.equal(state.teleportRelink, undefined);
        assert.deepEqual(log.alerts, [ [ 'Relink teleport', message ] ]);
    }
});

await test('an answer nobody waits for is dropped', () => {
    const { state, log, commands } = world(ROOM);

    commands.onTeleportRelinkResult(true);
    commands.openTeleportRelink(40);
    commands.onTeleportRelinkResult(true);

    assert.equal(state.teleportRelink.sourceId, 40);
    assert.deepEqual(log.alerts, []);
});

await test('a teleport gone or given away since the dialog opened fails without asking the server', () => {
    for (const gone of [ 40, 46 ]) {
        const { state, log, room, commands, send } = world(ROOM);

        commands.openTeleportRelink(40);
        state.selectTeleportRelinkTarget(2);
        room.objects = room.objects.filter(entry => entry.id !== gone);
        commands.submitTeleportRelink(send);

        assert.equal(state.teleportRelink, undefined);
        assert.deepEqual(log.sent, []);
        assert.deepEqual(log.alerts, [ [ 'Relink teleport', 'The teleports could not be linked.' ] ]);
    }
});
