/**
 * Build 128's `frameSource="counter"` on an avatar animation layer (`AnimationLayerData`, read in
 * `AvatarImageCache.getImageContainer`): the body part keeps the frame the counter is at instead of
 * the layer's own `frame`. The frame the cache settles on is the one it asks the structure for the
 * body part's offset at.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { AvatarBodyPartType, AvatarScaleType, IActionDefinition, IActiveActionData, IAnimationLayerData, IAssetAnimationFramePart, IAvatarImage } from '@nitrodevco/nitro-api';
import { Point } from 'pixi.js';

import { AssetAliasCollection } from '../src/avatar/alias';
import { AvatarAnimationLayerData } from '../src/avatar/animation/AvatarAnimationLayerData';
import { AvatarStructure } from '../src/avatar/AvatarStructure';
import { AvatarImageCache } from '../src/avatar/cache/AvatarImageCache';

const BODY_PART = 'torso' as AvatarBodyPartType;

const layer = (part: Partial<IAssetAnimationFramePart> & { frameSource?: string }) => new AvatarAnimationLayerData({ id: BODY_PART, ...part }, AvatarAnimationLayerData.BODYPART, undefined);

/** The frame `getImageContainer` uses for a frame count, the animation's layer for the body part being `layerData`. */
const frameUsed = (layerData: IAnimationLayerData, frameCount: number, { startFrame = 0, startFromFrameZero = false } = {}): number => {
    const frames: number[] = [];
    const structure = {
        getAnimation: () => ({ getLayerData: () => layerData, removeData: [] }),
        getParts: () => [],
        getFrameBodyPartOffset: (_action: IActiveActionData, _direction: number, frame: number) => {
            frames.push(frame);

            return new Point();
        },
    };
    const avatar = { getFigure: () => undefined };
    const cache = new AvatarImageCache(structure as unknown as AvatarStructure, avatar as unknown as IAvatarImage, {} as AssetAliasCollection, AvatarScaleType.Large);
    const definition = { isAnimation: true, startFromFrameZero, state: 'fx' } as unknown as IActionDefinition;
    const action: IActiveActionData = { id: 'fx', type: 'fx' as IActiveActionData['type'], actionParameter: '1', definition, startFrame, overridingAction: undefined };

    cache.getBodyPartCache(BODY_PART).setAction(action, 0);
    cache.getImageContainer(BODY_PART, frameCount, true);

    assert.equal(frames.length, 1);

    return frames[0];
};

void test('a layer reads frameSource="counter" and nothing else as keeping the counter\'s frame', () => {
    assert.equal(layer({ frame: 2, frameSource: 'counter' }).frameFromCounter, true);
    assert.equal(layer({ frame: 2 }).frameFromCounter, false);
    assert.equal(layer({ frame: 2, frameSource: 'layer' }).frameFromCounter, false);
});

void test('a layer takes the body part to its own frame', () => {
    assert.equal(frameUsed(layer({ frame: 2 }), 7), 2);
});

void test('a frameSource="counter" layer keeps the counter\'s frame', () => {
    assert.equal(frameUsed(layer({ frame: 2, frameSource: 'counter' }), 7), 7);
});

void test('the counter\'s frame counts from the action\'s start when its definition starts from frame zero', () => {
    assert.equal(frameUsed(layer({ frame: 2, frameSource: 'counter' }), 7, { startFrame: 3, startFromFrameZero: true }), 4);
    assert.equal(frameUsed(layer({ frame: 2 }), 7, { startFrame: 3, startFromFrameZero: true }), 2);
});
