/**
 * What `FurnitureParticleSystem` draws, against Flash's: seven of Habbo's fireworks have a `blend`
 * under 1, whose sparks leave trails; a burst can die out before the next; a particle with no image
 * is a white point; everything lands on whole pixels.
 */
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';

import { IGraphicAsset, IParticleSystem, IParticleSystemEmitter, IRoomObjectSprite } from '@nitrodevco/nitro-api';
import { Container, Sprite, Texture } from 'pixi.js';

import { AnimatedFurnitureVisualization, FurnitureParticleSystem, RoomObjectSprite, TextureUtils } from '../../src';

const CANVAS_LAYER = 1;
const SPARK = { texture: new Texture(), offsetX: -3, offsetY: -2 } as unknown as IGraphicAsset;

interface Drawn {
    clear: boolean;
    clearColor: readonly number[] | undefined;
    /** What is drawn, in order: the background laid over the last frame, then the particles. */
    sprites: { texture: Texture; x: number; y: number; scale: number; alpha: number; tint: number }[];
}

let drawn: Drawn[] = [];
const random = Math.random;

beforeEach(() => {
    drawn = [];

    mock.method(TextureUtils, 'writeToTexture', (container: Container, target: Texture, clear = true, _transform?: unknown, clearColor?: readonly number[]) => {
        const sprites = (container.children as Sprite[]).filter(child => child.visible);

        drawn.push({ clear, clearColor, sprites: sprites.map(sprite => ({ texture: sprite.texture, x: sprite.x, y: sprite.y, scale: sprite.scale.x, alpha: sprite.alpha, tint: sprite.tint })) });

        return target;
    });
});

afterEach(() => {
    mock.restoreAll();
    Math.random = random;
});

/** A system playing effect 1 on a 40 x 40 canvas whose point is (20, 30). */
const play = (system: Partial<IParticleSystem>, emitter: Partial<IParticleSystemEmitter>) => {
    const canvas: IRoomObjectSprite = new RoomObjectSprite();

    canvas.texture = { width: 40, height: 40 } as Texture;
    canvas.offsetX = -20;
    canvas.offsetY = -30;

    const particles = new FurnitureParticleSystem({
        getSprite: (id: number) => (id === CANVAS_LAYER ? canvas : new RoomObjectSprite()),
        asset: { getAsset: (name: string) => (name === 'spark' ? SPARK : undefined) },
    } as unknown as AnimatedFurnitureVisualization);

    particles.parseData({
        size: 64,
        canvasId: CANVAS_LAYER,
        offsetY: 0,
        ...system,
        emitters: [ { id: 1, spriteId: 0, maxNumParticles: 1, particlesPerFrame: 1, burstPulse: 1, fuseTime: 2, simulation: { shape: 'sphere' }, particles: [ { lifeTime: 1, frames: [ 'spark' ] } ], ...emitter } ],
    });
    particles.setAnimation(1);
    drawn = [];

    return particles;
};

const tick = (particles: FurnitureParticleSystem, times: number) => {
    for (let i = 0; i < times; i++) particles.updateAnimation();
};

void test('a canvas is filled with opaque black where the data names no colour, and clear for one without its alpha', () => {
    tick(play({}, {}), 3);
    assert.deepEqual(drawn.at(-1)?.clearColor, [ 0, 0, 0, 1 ]);
    assert.equal(drawn.at(-1)?.clear, true);

    tick(play({ bgColor: 'ffffff' }, {}), 3);
    assert.deepEqual(drawn.at(-1)?.clearColor, [ 0, 0, 0, 0 ]);
});

void test('a blend under 1 lays the background over the last frame instead of clearing it', () => {
    tick(play({ blend: 0.35 }, {}), 3);

    const { clear, sprites } = drawn.at(-1)!;

    assert.equal(clear, false);
    assert.equal(sprites.length, 2);
    assert.deepEqual({ ...sprites[0], alpha: Math.round(sprites[0].alpha * 100) / 100 }, { texture: Texture.WHITE, x: 0, y: 0, scale: 40, alpha: 0.35, tint: 0 });
    assert.equal(sprites[1].texture, SPARK.texture);
});

void test('trails fade out after the last particle, then the canvas is emptied and left alone', () => {
    const particles = play({ blend: 0.5 }, {});

    tick(particles, 60);

    const last = drawn.at(-1)!;
    const faded = drawn.filter(frame => !frame.clear && (frame.sprites.length === 1)).length;

    assert.ok(faded >= 9, `the trail had ${faded} frames to fade by half in`);
    assert.deepEqual([ last.clear, last.sprites.length, last.clearColor ], [ true, 0, [ 0, 0, 0, 1 ] ]);

    const count = drawn.length;

    tick(particles, 20);
    assert.equal(drawn.length, count);
});

void test('a burst that dies out before the next does not end the effect', () => {
    // A life of 10 ticks at most, a burst every 25.
    tick(play({}, { maxNumParticles: 3, burstPulse: 25, particles: [ { lifeTime: 0, frames: [ 'spark' ] } ] }), 90);

    const bursts = drawn.filter((frame, index) => frame.sprites.length && !drawn[index - 1]?.sprites.length).length;

    assert.equal(bursts, 3);
});

void test('a particle with no image is a white point of 2 x 2, and a frame with none keeps its turn', () => {
    tick(play({}, { particles: [ { lifeTime: 0, fade: true, frames: [] } ] }), 3);

    const [ point ] = drawn.at(-1)!.sprites;

    assert.deepEqual([ point.texture, point.scale, point.alpha, point.x, point.y ], [ Texture.WHITE, 2, 1, 19, 29 ]);

    tick(play({}, { particles: [ { lifeTime: 0, frames: [ 'spark', 'missing' ] } ] }), 6);

    const shown = drawn.filter(frame => frame.sprites.length).map(frame => frame.sprites[0].texture);

    assert.ok(shown.length >= 4);
    shown.forEach((texture, index) => index && assert.notEqual(texture, shown[index - 1]));
});

void test('particles land on whole pixels, cut towards zero', () => {
    tick(play({}, { maxNumParticles: 40, particlesPerFrame: 20, simulation: { shape: 'sphere', energy: 37, gravity: 3, airFriction: 0.1 }, particles: [ { lifeTime: 20, frames: [ 'spark' ] } ] }), 12);

    const positions = drawn.flatMap(frame => frame.sprites.flatMap(sprite => [ sprite.x, sprite.y ]));

    assert.ok(positions.length > 200);
    assert.ok(positions.every(Number.isInteger));
});

void test('an emitter with no direction, or a shape Flash does not know, stays where it starts', () => {
    tick(play({}, { simulation: { shape: 'ring', energy: 200, force: 200, direction: 0 } }), 3);

    assert.deepEqual([ drawn.at(-1)!.sprites[0].x, drawn.at(-1)!.sprites[0].y ], [ 17, 28 ]);
});
