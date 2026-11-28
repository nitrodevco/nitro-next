/**
 * `RoomCanvas`'s pointer types (`components/room/roomCanvasPointerType.ts`) over Pixi's own event
 * boundary: Pixi hands its `rightclick` listeners the click event itself, still typed `click`, so
 * the room took every right click for a click - it walked and selected, and build 116's furni area
 * menu never opened. The button tells the two apart.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { loadModule } from './load-source.mjs';

await import('pixi.js/events');

const { Container, EventBoundary, FederatedPointerEvent, Rectangle } = await import('pixi.js');
const { roomCanvasPointerType } = loadModule(readFileSync(new URL('../packages/nitro-react/src/components/room/roomCanvasPointerType.ts', import.meta.url), 'utf8'));

/** A press and release of `button` with `pointerType` on an interactive container, and the types its listeners heard. */
const pressAndRelease = (button, pointerType = 'mouse') => {
    const room = new Container();
    const heard = [];

    room.eventMode = 'static';
    room.hitArea = new Rectangle(0, 0, 100, 100);

    for (const listener of [ 'click', 'rightclick', 'tap' ]) room.on(listener, event => heard.push({ listener, type: event.type, as: roomCanvasPointerType(event) }));

    const boundary = new EventBoundary(room);

    for (const type of [ 'pointerdown', 'pointerup' ]) {
        const event = new FederatedPointerEvent(boundary);

        event.type = type;
        event.pointerType = pointerType;
        event.pointerId = 1;
        event.isPrimary = true;
        event.button = button;
        event.buttons = (type === 'pointerdown') ? (1 << button) : 0;
        event.global.set(10, 10);
        event.screen.set(10, 10);

        boundary.mapEvent(event);
    }

    return heard;
};

await test('a right click reaches the rightclick listener typed click, and is taken for a right click', () => {
    assert.deepEqual(pressAndRelease(2), [ { listener: 'rightclick', type: 'click', as: 'rightclick' } ]);
});

await test('a left click is a click, and a touch\'s tap is one too', () => {
    assert.deepEqual(pressAndRelease(0), [ { listener: 'click', type: 'click', as: 'click' } ]);
    assert.deepEqual(pressAndRelease(0, 'touch'), [ { listener: 'tap', type: 'click', as: 'click' } ]);
});

await test('every other event keeps its own type', () => {
    for (const type of [ 'pointerdown', 'pointermove', 'pointerup' ]) assert.equal(roomCanvasPointerType({ type, button: 2 }), type);
});
