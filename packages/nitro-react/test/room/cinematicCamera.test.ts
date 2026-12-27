/**
 * The wired cinematic camera (`src/cinematic`) on a room of plain numbers: what each operation does
 * to the canvas, what it takes from the user and gives back, and what the speeches answer.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { type IRoom, RoomEngineEvent, RoomEngineObjectEvent, RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';

import { CinematicCamera, type CinematicDarknessFrame } from '../../src/cinematic/CinematicCamera';
import { cinematicLightAt, createCinematicDarkness } from '../../src/cinematic/cinematicDarkness';
import { advanceCinematicEffects, type CinematicEffect, clearCinematicEffects, startCinematicEffect } from '../../src/cinematic/cinematicEffects';
import { cinematicSpeechLetters, layoutCinematicSpeech } from '../../src/cinematic/cinematicSpeechLayout';
import { CinematicTween } from '../../src/cinematic/cinematicTween';
import type { RoomCinematicState } from '../../src/context/room/store/RoomCinematicSlice';

const Unit = RoomObjectCategoryEnum.Unit;

const operation = (actionCode: number, params: number[] = [], text: string | null = null) => ({ actionCode, params, text });
/** Control: walking, chat, zoom, scale %, ms, -, skip, room speech, users, furni. */
const take = (scale = 100, time = 0, overrides: Record<number, number> = {}) => {
    const params = [ 0, 0, 0, scale, time, 0, 0, 0, 0, 0 ];

    for (const [ index, value ] of Object.entries(overrides)) params[Number(index)] = value;

    return operation(76, params);
};

const setup = () => {
    const listeners = new Map<string, Set<(event: unknown) => void>>();
    const objects = new Map<string, { x: number; y: number }>();
    const events: string[] = [];
    const controls: boolean[][] = [];
    const sent: unknown[][] = [];
    const states: RoomCinematicState[] = [];
    const drawn: { blur: number; darkness: CinematicDarknessFrame | undefined }[] = [];
    const log = { resets: 0, active: false, layersDisposed: 0 };
    const canvas = {
        width: 800,
        height: 600,
        scale: 1,
        isFlipped: false,
        screenOffsetX: 0,
        screenOffsetY: 0,
        temporaryOffsetX: 0,
        temporaryOffsetY: 0,
        geometry: { scale: 64, getScreenPoint: (point: { x: number; y: number }) => ({ x: point.x, y: point.y }) },
        setTemporaryOffset(x: number, y: number) {
            canvas.screenOffsetX += x - canvas.temporaryOffsetX;
            canvas.screenOffsetY += y - canvas.temporaryOffsetY;
            canvas.temporaryOffsetX = x;
            canvas.temporaryOffsetY = y;
        },
        setScale(scale: number) {
            canvas.scale = scale;
        },
    };
    const dispatch = (event: { type: string }) => {
        events.push(event.type);

        for (const listener of listeners.get(event.type) ?? []) listener(event);
    };
    const room = {
        roomId: 5,
        canvas,
        eventDispatcher: {
            addEventListener: (type: string, listener: (event: unknown) => void) => {
                listeners.set(type, (listeners.get(type) ?? new Set()).add(listener));
            },
            removeEventListener: (type: string, listener: (event: unknown) => void) => listeners.get(type)?.delete(listener),
        },
        dispatchEvent: dispatch,
        setCinematicControl: (...args: boolean[]) => controls.push(args),
        setRoomInstanceRenderingCanvasOffset: ({ x, y }: { x: number; y: number }) => {
            canvas.screenOffsetX = x;
            canvas.screenOffsetY = y;
        },
        getRoomObject: (id: number, category: number) => (objects.has(`${category}:${id}`) ? { id, instanceId: id * 10, visualization: { getBoundingRectangle: () => ({ x: -20, y: -80, width: 40, height: 80 }) } } : undefined),
        getRoomObjectsForCategory: (category: number) => [ ...objects.keys() ].filter(key => key.startsWith(`${category}:`)).map(key => ({ id: Number(key.split(':')[1]), instanceId: Number(key.split(':')[1]) * 10 })),
        getRoomObjectScreenLocation: (id: number, category: number) => {
            const at = objects.get(`${category}:${id}`);

            return at && { x: (at.x * canvas.scale) + canvas.screenOffsetX, y: (at.y * canvas.scale) + canvas.screenOffsetY };
        },
    };
    const measure = {
        line: (text: string) => ({ markup: text, tabStops: [], textHeight: 24 }),
        nameWidth: () => 50,
        nextWidth: () => 40,
    };
    const camera = new CinematicCamera(room as unknown as IRoom, {
        send: (composer: { compose: () => unknown[] }) => sent.push(composer.compose()),
        setState: state => states.push(state),
        resetCamera: () => log.resets++,
        createLayers: () => ({ render: (blur, darkness) => drawn.push({ blur, darkness }), dispose: () => log.layersDisposed++ }),
        speakerOf: (category, id) => (objects.has(`${category}:${id}`) ? { kind: 'avatar', name: 'Speaker', figure: 'hd-1' } : undefined),
        layoutOf: (content, width, height) => layoutCinematicSpeech(content, width, height, measure),
        setActive: active => void (log.active = active),
    });
    const run = (time: number, frame = 50) => {
        for (let left = time; left > 0; left -= frame) {
            camera.step(Math.min(frame, left));
            camera.present(Math.min(frame, left));
        }
    };

    return { camera, canvas, room, objects, events, controls, sent, states, drawn, log, run, dispatch };
};

void test('taking the camera tells the store what goes, zooms, and stopping gives it all back', () => {
    const { camera, canvas, controls, states, log, run } = setup();

    camera.apply(take(200, 100, { 0: 1, 1: 1, 6: 1, 7: 1 }));

    assert.deepEqual(controls.at(-1), [ true, true, false, false, false ]);
    assert.deepEqual(states.at(-1), { cinematicControlled: true, cinematicRunning: true, cinematicRoomSpeechVisible: true, cinematicChatAllowed: true, cinematicSkipAllowed: true });
    assert.equal(log.active, true);

    run(50);
    // Halfway, in log space.
    assert.ok(Math.abs(canvas.scale - Math.SQRT2) < 1e-9);
    run(50);
    assert.equal(canvas.scale, 2);

    camera.apply(operation(70, [ 100 ]));
    assert.equal(states.at(-1)?.cinematicRunning, false);
    assert.equal(states.at(-1)?.cinematicControlled, true);
    assert.equal(log.resets, 0);

    run(100);
    assert.equal(canvas.scale, 1);
    assert.equal(states.at(-1)?.cinematicControlled, false);
    assert.deepEqual(controls.at(-1), [ false ]);
    assert.equal(log.resets, 1);

    // The bars go over 350 ms, and then nothing runs any more.
    run(400);
    assert.equal(log.active, false);
    assert.equal(camera.getFrame().progress, 0);
});

void test('chat is only allowed where the room speech shows, and a missing parameter is off', () => {
    const { camera, states } = setup();

    camera.apply(take(100, 0, { 1: 1 }));
    assert.equal(states.at(-1)?.cinematicChatAllowed, false);

    camera.apply(operation(76, [ 2, 2, 2, 100 ]));
    assert.equal(states.at(-1)?.cinematicSkipAllowed, false);
});

void test('without the camera only the effects and the darkness do anything', () => {
    const { camera, canvas, log, drawn } = setup();

    camera.apply(operation(72, [ 100, 0, 5000, 0, 0 ]));
    camera.apply(operation(74, [ 0, 300 ]));
    camera.apply(operation(80, [ Unit, 1, 0, 0, 0, 1, 0 ], 'Hi'));
    assert.equal(log.active, false);
    assert.equal(canvas.scale, 1);

    camera.apply(operation(79, [ 0, 80, 4, 0, 0, 0, Unit, 1 ]));
    assert.equal(log.active, true);
    camera.step(200);
    camera.present(200);
    assert.ok(Math.abs((drawn.at(-1)?.darkness?.opacity ?? 0) - 0.8) < 1e-9);
    // Its object is not there: no light at all.
    assert.equal(drawn.at(-1)?.darkness?.light, undefined);
});

void test('a move ends with its target in the middle of the view, whatever the zoom', () => {
    const { camera, canvas, run } = setup();

    camera.apply(take(200));
    camera.apply(operation(72, [ 200, 2, 100_000, 50_000, 0, 0, -1 ]));
    run(200);

    // The point 100, 50 around the canvas's middle (400, 300), at scale 2.
    assert.equal(((100 + 400) * 2) + canvas.screenOffsetX, 400);
    assert.equal(((50 + 300) * 2) + canvas.screenOffsetY, 300);
});

void test('a followed object is caught up with and let go of once it leaves', () => {
    const { camera, canvas, objects, dispatch, run } = setup();

    objects.set(`${Unit}:1`, { x: 1000, y: 700 });
    camera.apply(take());
    camera.apply(operation(73, [ Unit, 1 ]));
    run(5000);
    assert.equal(Math.round(1000 + canvas.screenOffsetX), 400);
    // Its bounds' middle is 40 above its feet.
    assert.equal(Math.round(700 - 40 + canvas.screenOffsetY), 300);

    const { screenOffsetX } = canvas;

    dispatch(new RoomEngineObjectEvent(RoomEngineObjectEvent.REMOVED, 5, 1, Unit));
    objects.set(`${Unit}:1`, { x: 0, y: 0 });
    run(500);
    assert.equal(canvas.screenOffsetX, screenOffsetX);
});

void test('the shake lies over the camera and leaves it where it was', () => {
    const { camera, canvas, run } = setup();

    camera.apply(take());
    camera.apply(operation(71, [ 300, 20 ]));
    camera.step(50);
    assert.notEqual(canvas.temporaryOffsetX, 0);
    assert.equal(canvas.screenOffsetX, Math.round(canvas.screenOffsetX));
    run(300);
    assert.equal(canvas.temporaryOffsetX, 0);
    assert.ok(Math.abs(canvas.screenOffsetX) < 1e-9);
});

void test('the user\'s zoom ends the camera\'s where it is allowed, and not where it is not', () => {
    const { camera, canvas, dispatch, run } = setup();

    camera.apply(take(400, 100));
    run(50);
    dispatch(new RoomEngineEvent(RoomEngineEvent.CINEMATIC_CAMERA_MANUAL_ZOOM, 5));
    run(50);
    assert.equal(canvas.scale, 4);

    camera.apply(take(100, 100, { 2: 1 }));
    run(50);
    dispatch(new RoomEngineEvent(RoomEngineEvent.CINEMATIC_CAMERA_MANUAL_ZOOM, 5));
    run(50);
    assert.ok(Math.abs(canvas.scale - 2) < 1e-9);
});

void test('leaving the room mid sequence puts the zoom back and lets everything go', () => {
    const { camera, canvas, controls, states, log } = setup();

    camera.apply(take(400));
    camera.apply(operation(79, [ 0, 50, 4, 0, 0, 0, Unit, 1 ]));
    camera.step(50);
    camera.present(50);
    camera.dispose();
    assert.equal(canvas.scale, 1);
    assert.deepEqual(controls.at(-1), [ false ]);
    assert.equal(states.at(-1)?.cinematicControlled, false);
    assert.equal(log.active, false);
    assert.equal(log.layersDisposed, 1);

    camera.apply(take(400));
    assert.equal(canvas.scale, 1);
});

void test('a resize keeps the middle of the view where it is', () => {
    const { camera, canvas } = setup();

    camera.apply(take(200));
    canvas.width = 1000;
    camera.resize();
    assert.equal(canvas.screenOffsetX, -100);
});

void test('a light around everything in reach lights each object as it falls on it', () => {
    const { camera, objects, drawn } = setup();

    objects.set(`${Unit}:1`, { x: 100, y: 100 });
    objects.set(`${Unit}:2`, { x: 9000, y: 100 });
    camera.apply(take());
    camera.apply(operation(79, [ 0, 100, 2, 3, 0, 0, Unit, 1 ]));
    camera.step(200);
    camera.present(200);
    assert.deepEqual([ ...(drawn.at(-1)?.darkness?.levels ?? []) ], [ [ 10, 1 ] ]);
});

void test('a speech answers once: clicked, timed out, or cut short by its speaker leaving', () => {
    const { camera, objects, sent, dispatch, run } = setup();

    objects.set(`${Unit}:1`, { x: 400, y: 400 });
    camera.apply(take());

    camera.apply(operation(80, [ Unit, 1, 0, 1, 100, 7, 0 ], 'Hello'));
    run(160);

    const speech = camera.getFrame().speeches[0];

    speech.next();
    assert.deepEqual(sent, []);
    // 160 to fade in, five letters of 30 and the 100 before "Next".
    run(100);
    assert.equal(speech.getView()?.letters, 3);
    run(150);
    assert.equal(speech.getView()?.letters, 5);
    assert.equal(speech.getView()?.nextVisible, true);
    speech.next();
    speech.next();
    assert.deepEqual(sent, [ [ 5, 7, 0 ] ]);
    run(200);
    assert.equal(camera.getFrame().speeches.length, 0);

    camera.apply(operation(80, [ Unit, 1, 200, 0, -1, 8, 0 ], 'Hello'));
    run(400);
    assert.deepEqual(sent.at(-1), [ 5, 8, 1 ]);
    run(200);

    camera.apply(operation(80, [ Unit, 1, 0, 0, -1, 9, 0 ], 'One'));
    run(50);
    // The next line of the same speaker, which waits for this one to fade.
    camera.apply(operation(80, [ Unit, 1, 0, 0, -1, 10, 0 ], 'Two'));
    dispatch(new RoomEngineObjectEvent(RoomEngineObjectEvent.REMOVED, 5, 1, Unit));
    assert.deepEqual(sent.slice(-2), [ [ 5, 9, 2 ], [ 5, 10, 2 ] ]);

    // One whose speaker is not there is over at once.
    camera.apply(operation(80, [ Unit, 99, 0, 0, -1, 11, 0 ], 'Nobody'));
    assert.deepEqual(sent.at(-1), [ 5, 11, 2 ]);
});

void test('a speech stands over its speaker, and beside another card', () => {
    const { camera, objects, run } = setup();

    objects.set(`${Unit}:1`, { x: 400, y: 380 });
    objects.set(`${Unit}:2`, { x: 420, y: 380 });
    camera.apply(take());
    camera.apply(operation(80, [ Unit, 1, 0, 0, -1, 1, 0 ], 'Hello'));
    run(400);

    const [ first ] = camera.getFrame().speeches;
    const height = first.getView()?.layout.height ?? 0;

    assert.equal(first.position.alpha, 1);
    assert.equal(first.position.x, 400 - 210);
    assert.equal(first.position.y, 380 - 80 - 10 - height);
    assert.equal(first.getView()?.pointerOnTop, false);

    camera.apply(operation(80, [ Unit, 2, 0, 0, -1, 2, 0 ], 'Hello'));
    run(400);
    // The newest takes its place first; the older one makes way, under its speaker.
    assert.equal(camera.getFrame().speeches[1].position.y, 380 - 80 - 10 - height);
    assert.equal(first.position.y, 390);
    assert.equal(first.getView()?.pointerOnTop, true);
});

void test('letters are what a revealed line is cut by: tags whole, an entity one letter', () => {
    const { letters, offsets } = cinematicSpeechLetters('<b>a&lt;</b>b');

    assert.equal(letters, 'a<b');
    assert.deepEqual(offsets, [ 0, 4, 8, 13 ]);
});

void test('a line too long for the area takes a wider card, then smaller letters', () => {
    const sizes: [ number, number ][] = [];
    const layout = layoutCinematicSpeech({ speaker: { kind: 'furni', name: 'Chair' }, category: RoomObjectCategoryEnum.Floor, objectId: 1, text: 'x', hasNext: true, portraitRight: true }, 700, 200, {
        line: (_text, width, fontSize) => {
            sizes.push([ width, fontSize ]);

            return { markup: 'x', tabStops: [], textHeight: fontSize * 5 };
        },
        nameWidth: () => 1000,
        nextWidth: () => 80,
    });

    assert.deepEqual(sizes, [ [ 310, 20 ], [ 450, 20 ], [ 450, 19 ] ]);
    assert.deepEqual([ layout.width, layout.text.x, layout.nameWidth, layout.next.x, layout.portrait.x ], [ 560, 22, 534, 560 - 92 - 22, 560 - 56 - 16 ]);
});

void test('an effect sways the camera only while it has it, and a cleared one fades to nothing', () => {
    const effects: CinematicEffect[] = [];

    startCinematicEffect(effects, false, 2, 0, 1, false);
    assert.equal(effects.length, 0);
    startCinematicEffect(effects, true, 2, 0, 1, false);

    const offset = { x: 0, y: 0 };

    advanceCinematicEffects(effects, 200, true, 1, offset);
    assert.ok(Math.abs(offset.x - (Math.sin(0.36) * 36)) < 1e-9);
    // Its own duration: 0 plays on.
    advanceCinematicEffects(effects, 60_000, true, 1, offset);
    assert.equal(effects.length, 1);
    clearCinematicEffects(effects);
    advanceCinematicEffects(effects, 500, true, 1, offset);
    assert.equal(effects[0].strength, 0.5);
    advanceCinematicEffects(effects, 500, true, 1, offset);
    assert.equal(effects.length, 0);
});

void test('a tween reads its start on its first step', () => {
    const target = { value: 1 };
    const tween = new CinematicTween(target, 100).animate('value', 11);

    target.value = 3;
    tween.advance(50);
    assert.equal(target.value, 7);
});

void test('the light is whole inside its inner ratio and gone at its radius', () => {
    const darkness = createCinematicDarkness();

    darkness.innerRatio = 224;
    assert.equal(cinematicLightAt(darkness, 0.8), 1);
    assert.equal(cinematicLightAt(darkness, 1), 0);
});
