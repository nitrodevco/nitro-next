import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FurnitureTypeEnum, IFurnitureData } from '@nitrodevco/nitro-api';

import { FurnitureDataLookup, getRoomPlaneClassName } from '../../src/utils/furnitureData';

const table = (type: FurnitureTypeEnum, ...items: [ number, string ][]) => Object.fromEntries(items.map(([ id, className ]) => [ id, { id, className, fullName: className, type } as IFurnitureData ]));

const lookup: FurnitureDataLookup = {
    floorItems: table(FurnitureTypeEnum.Floor, [ 500, 'floor' ]),
    wallItems: table(FurnitureTypeEnum.Wall, [ 10, 'wallpaper' ], [ 11, 'floor' ], [ 12, 'landscape' ], [ 3001, 'poster' ]),
};

void test('the wallpaper, the floor and the landscape are found by class name', () => {
    assert.equal(getRoomPlaneClassName(lookup, 10), 'wallpaper');
    assert.equal(getRoomPlaneClassName(lookup, 11), 'floor');
    assert.equal(getRoomPlaneClassName(lookup, 12), 'landscape');
});

void test('any other wall item, or a type the furni data does not have, is not one of them', () => {
    assert.equal(getRoomPlaneClassName(lookup, 3001), undefined);
    assert.equal(getRoomPlaneClassName(lookup, 4057), undefined);
});

void test('a floor item is never one of them, whatever its class name', () => {
    assert.equal(getRoomPlaneClassName(lookup, 500), undefined);
});
