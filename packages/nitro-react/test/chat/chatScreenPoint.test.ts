/**
 * `chatScreenPoint`: a room location on screen, from the canvas's middle at its scale, negated in a
 * flipped room, plus the canvas offset.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Vector3d } from '@nitrodevco/nitro-api';

import { chatScreenPoint } from '../../src/chat/chatScreenPoint';

// The geometry's screen point for the location: 10 right, 4 down of the room's origin.
const canvas = (isFlipped: boolean) => ({ width: 800, height: 600, scale: 2, isFlipped, geometry: { getScreenPoint: () => ({ x: 10, y: 4 }) } }) as unknown as Parameters<typeof chatScreenPoint>[0];
const offset = { x: 30, y: 20 };

void test('a location lands at the canvas middle plus its screen point, both at the scale, and the offset', () => {
    const point = chatScreenPoint(canvas(false), offset, new Vector3d(1, 1, 0));

    assert.deepEqual([ point.x, point.y ], [ (800 * 2 / 2) + (10 * 2) + 30, (600 * 2 / 2) + (4 * 2) + 20 ]);
});

void test('a flipped room negates the scale, as getRoomCanvasIsFlipped does', () => {
    const point = chatScreenPoint(canvas(true), offset, new Vector3d(1, 1, 0));

    assert.deepEqual([ point.x, point.y ], [ (800 * -2 / 2) + (10 * -2) + 30, (600 * -2 / 2) + (4 * -2) + 20 ]);
});

void test('no location is the canvas middle alone, without the offset', () => {
    const point = chatScreenPoint(canvas(false), offset, undefined);

    assert.deepEqual([ point.x, point.y ], [ 800, 600 ]);
});
