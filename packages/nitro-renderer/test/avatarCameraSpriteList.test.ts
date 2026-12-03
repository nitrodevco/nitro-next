/**
 * Build 128's `AvatarVisualization.getSpriteList`, the avatar in the camera's render data: the
 * shadow's z is its depth relative to the avatar sprite's, and for an avatar that cannot stand up
 * the effect's sprites and the shadow are moved back by the effect's `avatar` sprite offset (its
 * direction offset and its layer's dy), which the room sprite takes and the figure's parts do not.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RoomObjectSpriteData } from '@nitrodevco/nitro-api';

import { AvatarVisualization } from '../src/room/object/visualization/avatar/AvatarVisualization';

const AVATAR_SPRITE_Y = -10;
const AVATAR_LAYER_DY = -5;
const SHADOW_Y = -7;
const EFFECT_ASSET_Y = -20;

const spriteData = (id: string, member: string, offsetY: number) => ({
    id,
    member,
    hasDirections: false,
    hasStaticY: false,
    ink: 0,
    getDirectionOffsetX: () => 0,
    getDirectionOffsetY: () => offsetY,
    getDirectionOffsetZ: () => 0,
});

const spriteList = (canStandUp: boolean): RoomObjectSpriteData[] => {
    const figurePart = new RoomObjectSpriteData();

    figurePart.name = 'h_std_bd_1_2_0';
    figurePart.x = 0;
    figurePart.y = 0;
    figurePart.z = 0;

    const avatarSprite = spriteData('avatar', '', AVATAR_SPRITE_Y);
    const effectSprite = spriteData('fx', 'fx_1', 0);
    const avatarImage = {
        getServerRenderData: () => [ figurePart ],
        getSprites: () => [ avatarSprite, effectSprite ],
        getDirection: () => 2,
        getLayerData: (sprite: unknown) => ((sprite === avatarSprite) ? { dx: 0, dy: AVATAR_LAYER_DY, dd: 0, animationFrame: 0 } : undefined),
        getScale: () => 'h',
        getAsset: (name: string) => ((name === 'h_fx_1_0_0') ? { offsetX: -10, offsetY: EFFECT_ASSET_Y, rectangle: { width: 30, height: 40 } } : undefined),
        avatarSpriteData: undefined,
    };
    const visualization = new AvatarVisualization();

    Object.assign(visualization, {
        _avatarImage: avatarImage,
        _canStandUp: canStandUp,
        _sprites: [
            { relativeDepth: -0.01 },
            { alpha: 50, offsetX: -17, offsetY: SHADOW_Y, name: 'h_std_sd_1_0_0', width: 40, height: 20, relativeDepth: 1 },
        ],
    });

    return visualization.getSpriteList();
};

const named = (sprites: RoomObjectSpriteData[], name: string) => {
    const sprite = sprites.find(entry => entry.name === name);

    assert.ok(sprite, name);

    return sprite;
};

void test('the figure\'s parts come first, the effect\'s sprites next and the shadow last', () => {
    assert.deepEqual(spriteList(true).map(sprite => sprite.name), [ 'h_std_bd_1_2_0', 'h_fx_1_0_0', 'h_std_sd_1_0_0' ]);
});

void test('the shadow\'s z is its depth relative to the avatar sprite\'s', () => {
    assert.ok(Math.abs(named(spriteList(true), 'h_std_sd_1_0_0').z - 1.01) < 1e-9);
});

void test('an effect sprite sorts just behind a figure part at the same depth', () => {
    const effect = named(spriteList(true), 'h_fx_1_0_0');

    assert.ok(effect.z > 0);
    assert.ok(effect.z < 1e-9);
});

void test('an avatar that can stand up keeps its effect\'s sprites and shadow where they are', () => {
    const sprites = spriteList(true);

    assert.equal(named(sprites, 'h_fx_1_0_0').y, EFFECT_ASSET_Y);
    assert.equal(named(sprites, 'h_std_sd_1_0_0').y, SHADOW_Y);
    assert.equal(named(sprites, 'h_std_bd_1_2_0').y, 0);
});

void test('an avatar that cannot stand up has its effect\'s sprites and shadow moved by the effect\'s own offset', () => {
    const sprites = spriteList(false);
    const offset = AVATAR_SPRITE_Y + AVATAR_LAYER_DY;

    assert.equal(named(sprites, 'h_fx_1_0_0').y, EFFECT_ASSET_Y - offset);
    assert.equal(named(sprites, 'h_std_sd_1_0_0').y, SHADOW_Y - offset);
    assert.equal(named(sprites, 'h_std_bd_1_2_0').y, 0, 'the figure\'s parts are not moved');
});
