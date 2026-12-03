/**
 * Build 128's `RoomEngine.disposeRoom`: a previewer's room (`RoomId.makeRoomPreviewerId`) is disposed
 * without a `RoomEngineEvent.DISPOSED`, which a real room's disposal still sends. In the renderer the
 * event comes from `Room.dispose`, which `RoomEngine.disposeRoom` calls; both run here as they are,
 * on stand-ins for what they touch. The room's modules import each other through `GetRoomEngine`, a
 * cycle the bundled package tests cannot order, which is why this is not a renderer package test.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import { classMembers, loadModule, transpile } from './load-source.mjs';

const read = path => readFileSync(new URL(`../packages/${path}`, import.meta.url), 'utf8');

const { RoomId } = loadModule(read('nitro-api/src/utils/RoomId.ts'));

class RoomEngineEvent {
    static DISPOSED = 'REE_DISPOSED';

    constructor(type, roomId) {
        this.type = type;
        this.roomId = roomId;
    }
}

const subjectOf = (path, names, globals) => {
    const members = classMembers(read(path), names);

    assert.equal(members.length, names.length, `${path}: ${names.join(', ')}`);

    return runInNewContext(transpile(`class Subject { ${members.join('\n')} }; Subject;`, { format: 'script' }), globals);
};

const Room = subjectOf('nitro-renderer/src/room/Room.ts', [ 'dispose' ], {
    GetRoomContentLoader: () => ({ cancelDownloads() {} }),
    RoomEngineEvent,
    RoomId,
});
const Engine = subjectOf('nitro-renderer/src/room/RoomEngine.ts', [ 'disposeRoom' ], { LoadMetrics: { event() {} } });

/** The events a room with this id sends when the engine disposes it. */
const eventsOnDispose = (roomId) => {
    const events = [];
    const disposable = () => ({ dispose() {} });
    const room = Object.assign(new Room(), {
        _roomId: roomId,
        _disposed: false,
        _eventDispatcher: {},
        _floorStack: new Map(),
        _wallStack: new Map(),
        _areaHides: new Map(),
        _bufferedWiredEffects: new Map(),
        _variableFx: disposable(),
        _model: disposable(),
        removeAllRoomObjectManagers() {},
        dispatchEvent: event => events.push(event),
    });
    const engine = Object.assign(new Engine(), { _rooms: new Map([ [ roomId, room ] ]) });

    engine.disposeRoom(roomId);

    assert.equal(room._disposed, true);
    assert.equal(engine._rooms.has(roomId), false);

    return events;
};

await test('disposing a room sends DISPOSED for it', () => {
    const events = eventsOnDispose(1234);

    assert.deepEqual(events.map(event => [ event.type, event.roomId ]), [ [ RoomEngineEvent.DISPOSED, 1234 ] ]);
});

await test('disposing a previewer\'s room sends no DISPOSED', () => {
    assert.deepEqual(eventsOnDispose(RoomId.makeRoomPreviewerId(RoomId.TEMP_ROOM_CATALOG)), []);
    assert.deepEqual(eventsOnDispose(RoomId.makeRoomPreviewerId(0xFFFF)), []);
});
