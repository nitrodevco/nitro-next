import assert from 'node:assert/strict';
import { test } from 'node:test';

import { IRoom } from '@nitrodevco/nitro-api';

import { createRoomStore } from '../src/context/room/store/RoomStore';

const room = (roomId: number) => ({ roomId, setStackingHeightMap: () => undefined, dispose: () => undefined }) as unknown as IRoom;

// Reported by players, 2026-12-25: the countdown stopped on a room change. Flash hands the chat input widget, and
// the countdown it runs, to the next room (`RoomUI._reuseRoomDesktopWidgetTypes`).
void test('the flood control block goes with the user into the next room, and nothing else of the chat does', () => {
    const store = createRoomStore();

    store.getState().setRoom(room(1));
    store.getState().setFloodBlock(30);
    store.setState({ chatInputContent: { mode: 'whisper', userName: 'a', stamp: 1 } });

    const { floodBlockStamp } = store.getState();

    assert.ok(floodBlockStamp > 0);

    for (const next of [ undefined, room(2) ]) {
        store.getState().setRoom(next);

        assert.equal(store.getState().floodBlockSeconds, 30);
        assert.equal(store.getState().floodBlockStamp, floodBlockStamp, 'the countdown goes on from where it was');
        assert.equal(store.getState().chatInputContent, undefined);
    }
});

// A client module's secondary room is drawn with a state of its own, which has no block in it.
void test('entering a room drawn before keeps the block too', () => {
    const store = createRoomStore();

    store.getState().setRoom(room(1));
    store.getState().setFloodBlock(30);
    store.getState().setRoom(room(2), { state: { floodBlockSeconds: 0, floodBlockStamp: 0, ownRoomIndex: 4 } });

    assert.equal(store.getState().floodBlockSeconds, 30);
    assert.equal(store.getState().ownRoomIndex, 4);
});
