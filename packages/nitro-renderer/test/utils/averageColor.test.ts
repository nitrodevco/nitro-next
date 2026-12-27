/** `Canvas.averageColor`: the mean of the pixels that show at all, whatever their alpha, and white when none do. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { averageColor } from '../../src/utils/averageColor';

void test('transparent pixels do not count, and each channel is cut to a whole number', () => {
    assert.equal(averageColor([ 10, 20, 30, 255, 21, 41, 60, 1, 200, 200, 200, 0 ]), 0x0F1E2D);
});

void test('a bitmap with nothing in it is white', () => {
    assert.equal(averageColor([]), 0xFFFFFF);
    assert.equal(averageColor([ 1, 2, 3, 0 ]), 0xFFFFFF);
});

void test('premultiplied bytes are read as the colour before its alpha', () => {
    assert.equal(averageColor([ 50, 25, 0, 127.5, 100, 50, 0, 255 ], true), 0x643200);
});
