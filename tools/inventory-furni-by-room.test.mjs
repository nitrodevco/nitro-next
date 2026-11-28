/**
 * The inventory's By Room tab of Habbo's build 116 (`UnknownClass_8f8603`): the four packets on
 * the wire (the port's headers 7720 and 7721, the same id both ways), the list's order, filters and
 * status line (`utils/furniByRoom.ts`), and the controller's life over the real slice and commands -
 * the 20 s request throttle, the selected room's details asked 300 ms later and at most once in 5 s
 * while unanswered, the guest room answer they come from, and the pick-up: the refusal for a frozen
 * room, the confirmation, the wait for its answer or 15 s, and the refresh after a success, asked
 * twice before the list is marked failed.
 *
 * Runs the real modules with the stores, the dialogs, the packets and the clock stubbed.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createLoader, loadModule } from './load-source.mjs';

const loadFile = createLoader();
const load = (path, dependencies = {}, globals = {}) => loadModule(readFileSync(new URL(`../packages/${path}.ts`, import.meta.url), 'utf8'), (name) => {
    assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);

    return dependencies[name];
}, { Math, Array, Object, Number, Map, Set, ...globals });

/** What a module loaded in its own context handed back, as values of this one. */
const plain = value => JSON.parse(JSON.stringify(value));

const packets = new URL('../packages/nitro-packets/src/', import.meta.url);
const communication = new URL('../packages/nitro-api/src/communication/', import.meta.url);
const binary = new URL('../packages/nitro-api/src/utils/', import.meta.url);
const external = { '@nitrodevco/nitro-api': {} };
const { IncomingHeader } = loadFile(new URL('IncomingHeader.ts', packets), external);
const { OutgoingHeader } = loadFile(new URL('OutgoingHeader.ts', packets), external);
const { FurniByRoomInventoryMessage } = loadFile(new URL('incoming/Inventory/Furni/FurniByRoomInventoryMessage.ts', packets), external);
const { PickUpAllItemsFromRoomResultMessage } = loadFile(new URL('incoming/Inventory/Furni/PickUpAllItemsFromRoomResultMessage.ts', packets), external);
const { RequestFurniByRoomComposer } = loadFile(new URL('outgoing/Inventory/Furni/RequestFurniByRoomComposer.ts', packets), external);
const { PickUpAllItemsFromRoomComposer } = loadFile(new URL('outgoing/Inventory/Furni/PickUpAllItemsFromRoomComposer.ts', packets), external);
const { EvaWireDataWrapper } = loadFile(new URL('EvaWireDataWrapper.ts', communication), external);
const { BinaryReader } = loadFile(new URL('BinaryReader.ts', binary), external, { TextDecoder });

/** The body of a packet as the server writes it - big-endian ints, a string as its byte length then its UTF-8, a boolean as one byte - read by the client's own wrapper. */
const wire = (hex, header) => new EvaWireDataWrapper(header, new BinaryReader(Uint8Array.from(Buffer.from(hex.replace(/\s+/g, ''), 'hex')).buffer));

await test('the four packets have the port\'s own headers, the same id both ways', () => {
    assert.equal(OutgoingHeader.RequestFurniByRoomComposer, 7720);
    assert.equal(IncomingHeader.FurniByRoomInventoryMessage, 7720);
    assert.equal(OutgoingHeader.PickUpAllItemsFromRoomComposer, 7721);
    assert.equal(IncomingHeader.PickUpAllItemsFromRoomResultMessage, 7721);
});

await test('the list is a count, then each room\'s id, name, owner, door mode and furni count', () => {
    const wrapper = wire(`
        00000002
        0000002a 0003 44656e 0003 426f62 00000001 00000007
        00000009 0004 c3a96c65 0000 00000006 0000000c
    `, IncomingHeader.FurniByRoomInventoryMessage);

    assert.deepEqual(plain(new FurniByRoomInventoryMessage().parse(wrapper)), {
        rooms: [
            { roomId: 42, roomName: 'Den', ownerName: 'Bob', doorMode: 1, furniCount: 7 },
            { roomId: 9, roomName: 'éle', ownerName: '', doorMode: 6, furniCount: 12 },
        ],
    });
    assert.equal(wrapper.bytesAvailable, false);

    const empty = wire('00000000', IncomingHeader.FurniByRoomInventoryMessage);

    assert.deepEqual(plain(new FurniByRoomInventoryMessage().parse(empty)), { rooms: [] });
    assert.equal(empty.bytesAvailable, false);
});

await test('a pick-up\'s result is the room\'s id and a boolean', () => {
    for (const [ hex, success ] of [ [ '0000002a01', true ], [ '0000002a00', false ] ]) {
        const wrapper = wire(hex, IncomingHeader.PickUpAllItemsFromRoomResultMessage);

        assert.deepEqual(plain(new PickUpAllItemsFromRoomResultMessage().parse(wrapper)), { roomId: 42, success });
        assert.equal(wrapper.bytesAvailable, false);
    }
});

await test('the list is asked for with no values, a pick-up with the room\'s id alone', () => {
    assert.deepEqual(plain(new RequestFurniByRoomComposer({}).compose()), []);
    assert.deepEqual(plain(new PickUpAllItemsFromRoomComposer({ roomId: 42 }).compose()), [ 42 ]);
});

const utils = load('nitro-react/src/utils/furniByRoom');
const room = (roomId, furniCount, roomName = `Room ${roomId}`, ownerName = 'Me', doorMode = 0) => ({ roomId, roomName, ownerName, doorMode, furniCount });

await test('the rooms go most furni first, as many in the order the server gave them', () => {
    const rooms = [ room(1, 3), room(2, 9), room(3, 3), room(4, 0), room(5, 9) ];

    assert.deepEqual(plain(utils.sortFurniByRoomRooms(rooms)).map(entry => entry.roomId), [ 2, 5, 1, 3, 4 ]);
    assert.deepEqual(rooms.map(entry => entry.roomId), [ 1, 2, 3, 4, 5 ]);
});

await test('the ownership menu: the user\'s rooms by the owner\'s name, case aside, a hidden owner someone else\'s', () => {
    const rooms = [ room(1, 1, 'Den', 'Me'), room(2, 1, 'Lobby', 'bob'), room(3, 1, 'Attic', 'ME'), room(4, 1, 'Secret', '') ];
    const ids = (ownership, userName = 'me') => plain(utils.filterFurniByRoomRooms(rooms, ownership, '', userName)).map(entry => entry.roomId);

    assert.deepEqual(plain(utils.FURNI_BY_ROOM_OWNERSHIPS.map(([ id ]) => id)), [ 'all', 'own', 'other' ]);
    assert.deepEqual(ids('all'), [ 1, 2, 3, 4 ]);
    assert.deepEqual(ids('own'), [ 1, 3 ]);
    assert.deepEqual(ids('other'), [ 2, 4 ]);
    // With no user name known only "all" lists anything.
    assert.deepEqual(ids('own', ''), []);
    assert.deepEqual(ids('other', ''), []);
    assert.deepEqual(ids('all', ''), [ 1, 2, 3, 4 ]);
});

await test('the search box: trimmed and lower case, in the room\'s name or its owner\'s', () => {
    const rooms = [ room(1, 1, 'Pixel Den', 'Me'), room(2, 1, 'Lobby', 'DenMaster'), room(3, 1, 'Attic', 'bob') ];
    const ids = text => plain(utils.filterFurniByRoomRooms(rooms, 'all', utils.furniByRoomSearchTerm(text), 'me')).map(entry => entry.roomId);

    assert.equal(utils.furniByRoomSearchTerm('  DEN '), 'den');
    assert.deepEqual(ids('  DEN '), [ 1, 2 ]);
    assert.deepEqual(ids('BOB'), [ 3 ]);
    assert.deepEqual(ids('   '), [ 1, 2, 3 ]);
    assert.deepEqual(ids('nowhere'), []);
    assert.deepEqual(plain(utils.filterFurniByRoomRooms(rooms, 'own', 'den', 'me')).map(entry => entry.roomId), [ 1 ]);
});

await test('the status line says why the list shows no room', () => {
    assert.deepEqual(plain(utils.furniByRoomStatusText(true, [ room(1, 1) ])), [ 'inventory.furnibyroom.load.failed', 'Could not load rooms. Reopen By Room to try again.' ]);
    assert.deepEqual(plain(utils.furniByRoomStatusText(false, null)), [ 'generic.loading', 'Loading…' ]);
    assert.deepEqual(plain(utils.furniByRoomStatusText(false, [])), [ 'inventory.furnibyroom.empty', 'None of your furniture is in a room.' ]);
    assert.deepEqual(plain(utils.furniByRoomStatusText(false, [ room(1, 1) ])), [ 'navigator.no_rooms', 'No rooms found' ]);
});

/** A clock and timers that move only when the test says so. */
const clock = () => {
    const timers = new Map();
    let now = 1000000;
    let nextId = 1;

    return {
        globals: {
            Date: { now: () => now },
            setTimeout: (fn, ms) => {
                const id = nextId++;

                timers.set(id, { at: now + Math.max(0, ms), fn });

                return id;
            },
            clearTimeout: id => timers.delete(id),
        },
        /** Moves the time on, running each timer due on the way in its order. */
        advance: (ms) => {
            const end = now + ms;

            for (;;) {
                const due = [ ...timers.entries() ].filter(([ , timer ]) => timer.at <= end).sort((a, b) => (a[1].at - b[1].at) || (a[0] - b[0]))[0];

                if (!due) break;

                timers.delete(due[0]);
                now = due[1].at;
                due[1].fn();
            }

            now = end;
        },
    };
};

/** An inventory store on the real slice, and the commands over it with the inventory open on the tab. */
const world = () => {
    const time = clock();
    const slice = load('nitro-react/src/context/inventory/store/InventoryFurniByRoomSlice');
    const state = {};
    const set = update => Object.assign(state, (typeof update === 'function') ? update(state) : update);

    Object.assign(state, slice.createInventoryFurniByRoomSlice(set));

    const log = { sent: [], alerts: [], confirms: [] };
    const system = { visibleWindows: { inventory: { tab: 'furni_by_room' } }, enabled: true };
    const composer = name => class {
        constructor(params) {
            this.name = name;
            this.params = params;
        }
    };

    const commands = load('nitro-react/src/commands/inventory/inventoryFurniByRoomCommands', {
        '@nitrodevco/nitro-packets': {
            GetGuestRoomComposer: composer('GetGuestRoom'),
            PickUpAllItemsFromRoomComposer: composer('PickUpAllItemsFromRoom'),
            RequestFurniByRoomComposer: composer('RequestFurniByRoom'),
        },
        '#base/context/communication': {},
        '#base/context/inventory': { FURNI_BY_ROOM_FROZEN_DOOR_MODE: slice.FURNI_BY_ROOM_FROZEN_DOOR_MODE, inventoryStore: { getState: () => state } },
        '#base/context/system': {
            configBoolean: key => (key === 'enable_furni_by_room_fetching') && system.enabled,
            systemStore: {
                getState: () => ({
                    visibleWindows: system.visibleWindows,
                    showAlert: (title, message) => log.alerts.push([ title, message ]),
                    showConfirm: (title, message, onConfirm, options) => {
                        log.confirms.push({ title, message, onConfirm, options });

                        return log.confirms.length;
                    },
                }),
            },
            // The hotel's text for the confirmation; every other key falls back to build 116's English.
            translate: (key, fallback, params) => ((key === 'inventory.furnibyroom.pickupall.description') ? `Pick up all from room: ${params.roomname}?` : fallback),
        },
        '#base/utils': utils,
    }, time.globals);

    const send = packet => log.sent.push(packet.params && Object.keys(packet.params).length ? `${packet.name}:${JSON.stringify(packet.params)}` : packet.name);

    /** The confirmation still up is answered: `ok` runs its ok, then it closes. */
    const answer = (ok) => {
        const confirm = log.confirms.at(-1);

        if (ok) confirm.onConfirm();
        confirm.options.onClose(ok ? 'WE_OK' : 'WE_CANCEL');
    };

    return { state, log, system, commands, send, time, answer };
};

const ERROR = [ 'Oops!', 'Something went wrong.' ];

await test('the list is asked for when the tab shows, at most once in 20 s', () => {
    const { log, commands, send, time } = world();

    commands.requestFurniByRoom(send);
    commands.requestFurniByRoom(send);
    assert.deepEqual(log.sent, [ 'RequestFurniByRoom' ]);

    time.advance(19999);
    commands.requestFurniByRoom(send);
    assert.equal(log.sent.length, 1);

    time.advance(1);
    commands.requestFurniByRoom(send);
    assert.deepEqual(log.sent, [ 'RequestFurniByRoom', 'RequestFurniByRoom' ]);
});

await test('the list goes in most furni first, without the last list\'s details, and starts the 20 s again', () => {
    const { state, log, commands, send, time } = world();

    commands.requestFurniByRoom(send);
    state.setFurniByRoomDetails(1, { description: 'old', ownerId: 3, doorMode: 0 });
    state.setFurniByRoomFailed(true);

    time.advance(15000);
    commands.onFurniByRoomInventory(send, [ room(1, 2), room(2, 5), room(3, 2) ]);

    assert.deepEqual(plain(state.furniByRoomRooms).map(entry => entry.roomId), [ 2, 1, 3 ]);
    assert.deepEqual(plain(state.furniByRoomDetails), {});
    assert.equal(state.furniByRoomFailed, false);

    // The answer, not the request, starts the throttle.
    time.advance(19999);
    commands.requestFurniByRoom(send);
    assert.equal(log.sent.length, 1);
});

await test('a selected room\'s details are asked for 300 ms later, while it is selected and the tab shows', () => {
    const { state, log, system, commands, send, time } = world();

    state.selectFurniByRoomRoom(42);
    commands.requestFurniByRoomDetails(send, 42);
    time.advance(299);
    assert.deepEqual(log.sent, []);

    time.advance(1);
    assert.deepEqual(log.sent, [ 'GetGuestRoom:{"roomId":42,"enterRoom":false,"roomForward":false}' ]);

    // Another room selected meanwhile, the tab left or the window closed: nothing is asked.
    commands.requestFurniByRoomDetails(send, 43);
    state.selectFurniByRoomRoom(44);
    time.advance(300);

    state.selectFurniByRoomRoom(43);
    commands.requestFurniByRoomDetails(send, 43);
    system.visibleWindows = { inventory: { tab: 'furni' } };
    time.advance(300);

    commands.requestFurniByRoomDetails(send, 43);
    system.visibleWindows = {};
    time.advance(300);

    // The tab off in the configuration.
    system.visibleWindows = { inventory: { tab: 'furni_by_room' } };
    system.enabled = false;
    commands.requestFurniByRoomDetails(send, 43);
    time.advance(300);

    assert.equal(log.sent.length, 1);
});

await test('a room selected again within 300 ms takes the timer over', () => {
    const { state, log, commands, send, time } = world();

    state.selectFurniByRoomRoom(42);
    commands.requestFurniByRoomDetails(send, 42);
    time.advance(200);
    state.selectFurniByRoomRoom(43);
    commands.requestFurniByRoomDetails(send, 43);
    time.advance(200);
    assert.deepEqual(log.sent, []);

    time.advance(100);
    assert.deepEqual(log.sent, [ 'GetGuestRoom:{"roomId":43,"enterRoom":false,"roomForward":false}' ]);
});

/** `GetGuestRoomResultMessage`'s fields the tab reads. */
const guestRoom = (roomId, extra = {}) => ({
    enterRoom: false,
    roomForward: false,
    roomInfo: { roomId, description: `About ${roomId}`, ownerId: 77, showOwner: true, doorMode: 1 },
    ...extra,
});

await test('an unanswered room is asked about again only after 5 s; an answered one not until the next list', () => {
    const { state, log, commands, send, time } = world();
    const ask = () => {
        commands.requestFurniByRoomDetails(send, 42);
        time.advance(300);
    };

    state.selectFurniByRoomRoom(42);
    ask();
    time.advance(4000);
    ask();
    assert.equal(log.sent.length, 1);

    time.advance(1000);
    ask();
    assert.equal(log.sent.length, 2);

    commands.onFurniByRoomGuestRoom(guestRoom(42));
    ask();
    assert.equal(log.sent.length, 2);

    // A new list forgets the details; the room is asked about at once.
    commands.onFurniByRoomInventory(send, [ room(42, 1) ]);
    ask();
    assert.equal(log.sent.length, 3);
});

await test('the guest room answer gives the details of a room the tab asked about, and of no other', () => {
    const { state, commands, send, time } = world();

    state.selectFurniByRoomRoom(42);
    commands.requestFurniByRoomDetails(send, 42);
    time.advance(300);

    // Another room's, or one that enters or forwards: not the tab's.
    commands.onFurniByRoomGuestRoom(guestRoom(43));
    commands.onFurniByRoomGuestRoom(guestRoom(42, { enterRoom: true }));
    commands.onFurniByRoomGuestRoom(guestRoom(42, { roomForward: true }));
    assert.deepEqual(plain(state.furniByRoomDetails), {});

    commands.onFurniByRoomGuestRoom(guestRoom(42));
    assert.deepEqual(plain(state.furniByRoomDetails), { 42: { description: 'About 42', ownerId: 77, doorMode: 1 } });

    // Answered once: a second answer is no longer the tab's.
    commands.onFurniByRoomGuestRoom(guestRoom(42, { roomInfo: { roomId: 42, description: 'changed', ownerId: 77, showOwner: true, doorMode: 1 } }));
    assert.equal(state.furniByRoomDetails[42].description, 'About 42');

    // A room that hides its owner has no owner to link to.
    state.selectFurniByRoomRoom(50);
    commands.requestFurniByRoomDetails(send, 50);
    time.advance(300);
    commands.onFurniByRoomGuestRoom(guestRoom(50, { roomInfo: { roomId: 50, description: '', ownerId: 77, showOwner: false, doorMode: 0 } }));
    assert.equal(state.furniByRoomDetails[50].ownerId, 0);
});

await test('a frozen room is refused with an alert, by its door mode in the list or in its details', () => {
    const { state, log, commands, send } = world();

    commands.onFurniByRoomInventory(send, [ room(1, 5, 'Ice', 'Me', 6), room(2, 3, 'Thawed', 'Me', 0) ]);

    commands.askToPickUpFurniFromRoom(send, 1);
    assert.deepEqual(log.alerts, [ [ 'Oops!', 'This room is closed to any sort of activity.' ] ]);

    state.setFurniByRoomDetails(2, { description: '', ownerId: 0, doorMode: 6 });
    commands.askToPickUpFurniFromRoom(send, 2);
    assert.equal(log.alerts.length, 2);
    assert.deepEqual(log.confirms, []);
    assert.deepEqual(log.sent, []);
});

await test('a pick-up is asked first, sent on ok, and waits for its answer with the button disabled', () => {
    const { state, log, commands, send, answer } = world();

    commands.onFurniByRoomInventory(send, [ room(42, 5, 'Den') ]);

    // A room the list does not hold is no pick-up.
    commands.askToPickUpFurniFromRoom(send, 99);
    assert.deepEqual(log.confirms, []);

    commands.askToPickUpFurniFromRoom(send, 42);
    assert.deepEqual(log.confirms.map(confirm => [ confirm.title, confirm.message ]), [ [ 'Pick up furni from here', 'Pick up all from room: Den?' ] ]);

    // Nothing while the confirmation is up.
    commands.askToPickUpFurniFromRoom(send, 42);
    assert.equal(log.confirms.length, 1);

    answer(false);
    assert.deepEqual(log.sent, []);

    commands.askToPickUpFurniFromRoom(send, 42);
    answer(true);
    assert.deepEqual(log.sent, [ 'PickUpAllItemsFromRoom:{"roomId":42}' ]);
    assert.equal(state.furniByRoomPickupRoomId, 42);

    // Nothing while it waits.
    commands.askToPickUpFurniFromRoom(send, 42);
    assert.equal(log.confirms.length, 2);
});

await test('a room gone from the list, or found frozen, while the confirmation was up fails without asking the server', () => {
    const changes = [
        ({ commands, send }) => commands.onFurniByRoomInventory(send, [ room(43, 1) ]),
        // Its details came meanwhile; the row's door mode is the one the room had when it was clicked.
        ({ state }) => state.setFurniByRoomDetails(42, { description: '', ownerId: 0, doorMode: 6 }),
    ];

    for (const change of changes) {
        const context = world();
        const { state, log, commands, send, answer } = context;

        commands.onFurniByRoomInventory(send, [ room(42, 5, 'Den') ]);
        commands.askToPickUpFurniFromRoom(send, 42);
        change(context);
        answer(true);

        assert.deepEqual(log.sent, []);
        assert.deepEqual(log.alerts, [ ERROR ]);
        assert.equal(state.furniByRoomPickupRoomId, -1);
    }
});

await test('a failed pick-up, or one unanswered for 15 s, ends on the error alert with the button enabled', () => {
    const { state, log, commands, send, time, answer } = world();

    commands.onFurniByRoomInventory(send, [ room(42, 5, 'Den') ]);
    commands.askToPickUpFurniFromRoom(send, 42);
    answer(true);

    // Another room's answer is not this one's.
    commands.onPickUpAllItemsFromRoomResult(send, 43, true);
    assert.equal(state.furniByRoomPickupRoomId, 42);

    commands.onPickUpAllItemsFromRoomResult(send, 42, false);
    assert.equal(state.furniByRoomPickupRoomId, -1);
    assert.deepEqual(log.alerts, [ ERROR ]);

    // The 15 s were stopped by the answer.
    time.advance(15000);
    assert.equal(log.alerts.length, 1);

    commands.askToPickUpFurniFromRoom(send, 42);
    answer(true);
    time.advance(14999);
    assert.equal(state.furniByRoomPickupRoomId, 42);

    time.advance(1);
    assert.equal(state.furniByRoomPickupRoomId, -1);
    assert.deepEqual(log.alerts, [ ERROR, ERROR ]);

    // An answer after the timeout is no one's.
    commands.onPickUpAllItemsFromRoomResult(send, 42, true);
    assert.equal(log.alerts.length, 2);
    time.advance(60000);
    assert.equal(log.sent.filter(sent => sent === 'RequestFurniByRoom').length, 0);
});

await test('after a pick-up the list is asked for again once the 20 s are up, and its answer ends the refresh', () => {
    const { state, log, commands, send, time, answer } = world();
    const requests = () => log.sent.filter(sent => sent === 'RequestFurniByRoom').length;

    commands.requestFurniByRoom(send);
    time.advance(1000);
    commands.onFurniByRoomInventory(send, [ room(42, 5, 'Den') ]);
    commands.askToPickUpFurniFromRoom(send, 42);
    answer(true);
    time.advance(2000);
    commands.onPickUpAllItemsFromRoomResult(send, 42, true);
    assert.equal(state.furniByRoomPickupRoomId, -1);
    assert.deepEqual(log.alerts, []);

    // 20 s after the list came.
    time.advance(17999);
    assert.equal(requests(), 1);

    time.advance(1);
    assert.equal(requests(), 2);

    commands.onFurniByRoomInventory(send, [ room(42, 0, 'Den') ]);
    time.advance(120000);
    assert.equal(requests(), 2);
    assert.equal(state.furniByRoomFailed, false);
});

await test('a refresh asked for twice in vain marks the list failed, until the tab asks again', () => {
    const { state, log, commands, send, time, answer } = world();
    const requests = () => log.sent.filter(sent => sent === 'RequestFurniByRoom').length;

    commands.onFurniByRoomInventory(send, [ room(42, 5, 'Den') ]);
    commands.askToPickUpFurniFromRoom(send, 42);
    answer(true);
    commands.onPickUpAllItemsFromRoomResult(send, 42, true);

    time.advance(20000);
    assert.equal(requests(), 1);

    time.advance(20000);
    assert.equal(requests(), 2);
    assert.equal(state.furniByRoomFailed, false);

    time.advance(20000);
    assert.equal(requests(), 2);
    assert.equal(state.furniByRoomFailed, true);

    // Opening the tab again asks, and the list is no longer failed.
    commands.requestFurniByRoom(send);
    assert.equal(requests(), 3);
    assert.equal(state.furniByRoomFailed, false);
});

await test('a refresh still waiting for the 20 s keeps waiting when a list comes meanwhile', () => {
    const { log, commands, send, time, answer } = world();
    const requests = () => log.sent.filter(sent => sent === 'RequestFurniByRoom').length;

    commands.requestFurniByRoom(send);
    commands.onFurniByRoomInventory(send, [ room(42, 5, 'Den') ]);
    commands.askToPickUpFurniFromRoom(send, 42);
    answer(true);
    commands.onPickUpAllItemsFromRoomResult(send, 42, true);

    time.advance(10000);
    commands.onFurniByRoomInventory(send, [ room(42, 5, 'Den') ]);

    // 20 s from that list, not from the first.
    time.advance(19999);
    assert.equal(requests(), 1);

    time.advance(1);
    assert.equal(requests(), 2);
});
