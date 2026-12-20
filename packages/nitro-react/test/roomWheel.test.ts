/**
 * The room's mouse wheel: `utils/flashWheelDelta`, the Flash `MOUSE_WHEEL` delta Habbo's JavaScript
 * client (`main.js`, `resolveFlashWheelEvent`) makes of a browser wheel event, and the zoom steps
 * build 145's `RoomDesktop` takes from it (`utils/roomZoomScales`, `getNextZoomScale`).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getFlashWheelDelta } from '../src/utils/flashWheelDelta';
import { getNextZoomScale, isOtherZoomScale } from '../src/utils/roomZoomScales';

type Wheel = { deltaX?: number; deltaY?: number; deltaMode?: number; wheelDelta?: number; wheelDeltaX?: number; wheelDeltaY?: number };

const wheel = (init: Wheel) => ({ deltaX: 0, deltaY: 0, deltaMode: 0, ...init }) as unknown as WheelEvent;

void test('a mouse notch is 3 away from the user and -3 towards', () => {
    assert.equal(getFlashWheelDelta(wheel({ deltaY: -120 })), 3);
    assert.equal(getFlashWheelDelta(wheel({ deltaY: 120 })), -3);
});

void test('lines count as 40 pixels and pages as 800', () => {
    assert.equal(getFlashWheelDelta(wheel({ deltaY: -3, deltaMode: 1 })), 3);
    assert.equal(getFlashWheelDelta(wheel({ deltaY: 1, deltaMode: 2 })), -20);
});

void test('the legacy wheelDelta wins where the browser still has it', () => {
    assert.equal(getFlashWheelDelta(wheel({ deltaY: 100, wheelDeltaY: -120 })), -3);
    assert.equal(getFlashWheelDelta(wheel({ deltaY: 100, wheelDelta: 240 })), 6);
});

void test('a touchpad step is a fraction, and a sideways swipe is not this wheel', () => {
    assert.equal(getFlashWheelDelta(wheel({ deltaY: -4 })), 0.1);
    assert.equal(getFlashWheelDelta(wheel({ deltaX: 30, deltaY: 4 })), 0);
    assert.equal(getFlashWheelDelta(wheel({})), 0);
});

void test('the zoom steps go in towards 16 and out towards a half, and stop at either end', () => {
    assert.equal(getNextZoomScale(1, 1), 2);
    assert.equal(getNextZoomScale(1, -1), 0.5);
    assert.equal(getNextZoomScale(16, 1), 16);
    assert.equal(getNextZoomScale(0.5, -1), 0.5);
    // Between steps (an animation's way there, a Ctrl+Alt click's odd scale): the next one past it.
    assert.equal(getNextZoomScale(1.5, 1), 2);
    assert.equal(getNextZoomScale(1.5, -1), 1);
    assert.equal(isOtherZoomScale(16, getNextZoomScale(16, 1)), false);
});
