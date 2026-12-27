/** `BitmapData.getColorBoundsRect`: the part of a picture that has something on it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { drawnBounds } from '../../src/utils/drawnBounds';

/** An RGBA picture from rows of alphas; its colours are black, which does not make a pixel empty. */
const picture = (rows: number[][]) => ({ pixels: rows.flat().flatMap(alpha => [ 0, 0, 0, alpha ]), width: rows[0].length, height: rows.length });

const boundsOf = (rows: number[][]) => {
    const { pixels, width, height } = picture(rows);
    const { x, y, width: drawnWidth, height: drawnHeight } = drawnBounds(pixels, width, height);

    return [ x, y, drawnWidth, drawnHeight ];
};

// A horse's head came with 30 empty rows under it, which are what a chat bubble kept of it.
void test('empty rows and columns round a picture are left out', () => {
    assert.deepEqual(boundsOf([ [ 0, 0, 0, 0 ], [ 0, 0, 1, 0 ], [ 0, 255, 0, 0 ], [ 0, 0, 0, 0 ], [ 0, 0, 0, 0 ] ]), [ 1, 1, 2, 2 ]);
});

void test('a picture drawn to its edges is kept whole', () => {
    assert.deepEqual(boundsOf([ [ 255, 0 ], [ 0, 255 ] ]), [ 0, 0, 2, 2 ]);
});

void test('a picture with nothing on it has no bounds', () => {
    assert.deepEqual(boundsOf([ [ 0, 0 ], [ 0, 0 ] ]), [ 0, 0, 0, 0 ]);
});
