/**
 * `RoomObjectLocationCacheItem`: depth from the rounded tile unless the model sets
 * `object_accurate_z_value` (wall items), and screen x/y left unrounded for the canvas's one snap.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { IRoomGeometry, IRoomObject, IVector3D, RoomObjectVariableEnum, Vector3d } from '@nitrodevco/nitro-api';

import { RoomObjectLocationCacheItem } from '../../src/room/object/cache/RoomObjectLocationCacheItem';

// A depth that differs between a location and its rounded tile, so the two paths are told apart.
const geometry = { updateId: 1, getScreenPosition: (location: IVector3D) => new Vector3d(location.x * 32, location.y * 16, (location.x * 10) + location.y) } as unknown as IRoomGeometry;

const object = (x: number, y: number, accurate: number | undefined) => ({
    updateCounter: 1,
    getLocation: () => new Vector3d(x, y, 0),
    model: { getValue: (key: RoomObjectVariableEnum) => ((key === RoomObjectVariableEnum.ObjectAccurateZValue) ? accurate : undefined) },
}) as unknown as IRoomObject;

void test('an object without the variable sorts by its rounded tile', () => {
    const location = new RoomObjectLocationCacheItem(RoomObjectVariableEnum.ObjectAccurateZValue).updateLocation(object(2.4, 3.6, undefined), geometry);

    assert.equal(location!.z, (2 * 10) + 4);
});

void test('an object with the variable set keeps its exact depth', () => {
    const location = new RoomObjectLocationCacheItem(RoomObjectVariableEnum.ObjectAccurateZValue).updateLocation(object(2.4, 3.6, 1), geometry);

    assert.equal(location!.z, (2.4 * 10) + 3.6);
});

void test('the variable set to 0 is the same as unset', () => {
    const location = new RoomObjectLocationCacheItem(RoomObjectVariableEnum.ObjectAccurateZValue).updateLocation(object(2.4, 3.6, 0), geometry);

    assert.equal(location!.z, (2 * 10) + 4);
});

void test('the screen x and y are left unrounded', () => {
    const location = new RoomObjectLocationCacheItem(RoomObjectVariableEnum.ObjectAccurateZValue).updateLocation(object(2.4, 3.6, undefined), geometry);

    assert.equal(location!.x, 2.4 * 32);
    assert.equal(location!.y, 3.6 * 16);
});
