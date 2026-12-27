/**
 * A room dragged by a finger (`components/room/roomPointerPoint.ts`) moves as one picture. The drag adds
 * the pointer's moves to the canvas offset, and `snapRoomSpriteCoordinate` rounds each sprite from that
 * offset: with moves of part of a pixel, sprites at different heights rounded over at different moments.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { loadModule } from '../../../tools/load-source.mjs';

const load = path => loadModule(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));
const { roomPointerPoint } = load('nitro-react/src/components/room/roomPointerPoint.ts');
const { drawnRoomSpriteShift, snapRoomSpriteCoordinate } = load('nitro-renderer/src/room/utils/snapRoomSpriteCoordinate.ts');

/** Where sprites stand on the room: on whole pixels, a rounding error off one, and at stack heights between them. */
const SPRITES = [ 100, 99.99999999999997, 131.2, 164.5, 180.8 ];
/** A camera's eased offset, which a drag starts from. */
const START_OFFSET = -14.383671769061696;
/** A finger's positions in stage pixels, at a device ratio of 2.625. */
const FINGER = Array.from({ length: 60 }, (_, index) => ({ x: 420 - (index * 1.3125), y: 354.375 - (index * 2.11) }));

/** Every sprite's distance from the first, on screen, after each move of a drag (`RoomCanvas.handleRoomDragging`, `RoomSpriteCanvas.renderObject`). */
const spacingsOver = (pointers) => {
    let offset = START_OFFSET;

    return pointers.map((pointer, index) => {
        offset += pointer.y - pointers[Math.max(0, index - 1)].y;

        const drawn = SPRITES.map(y => Math.round(offset + snapRoomSpriteCoordinate(y, offset, 1) + drawnRoomSpriteShift(offset)));

        return drawn.map(y => y - drawn[0]).join();
    });
};

await test('a pointer is on whole stage pixels, cut toward zero as an int is', () => {
    assert.deepEqual({ ...roomPointerPoint({ x: 446.25, y: 354.9 }) }, { x: 446, y: 354 });
    assert.deepEqual({ ...roomPointerPoint({ x: -3.7, y: 12 }) }, { x: -3, y: 12 });
});

await test('sprites keep their distances while a finger drags the room', () => {
    assert.equal(new Set(spacingsOver(FINGER.map(roomPointerPoint))).size, 1);
});

await test('the finger\'s own positions would shake them', () => {
    assert.ok(new Set(spacingsOver(FINGER)).size > 1);
});
