/**
 * `InventoryFurniFilterSlice.passInventoryFurniFilter`'s text half as build 136's
 * `FurniGridView.passFilter` has it: the name lower-cased in its own language's case against the
 * needle in that case, else the description, the chest name or the furni's original name.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FurnitureTypeEnum, IFurnitureData, LegacyDataType } from '@nitrodevco/nitro-api';

import { passInventoryFurniFilter } from '../src/context/inventory/store/InventoryFurniFilterSlice';
import { InventoryFurniGroup, InventoryFurniItem } from '../src/context/inventory/store/InventoryFurniGroup';

const item: InventoryFurniItem = {
    id: 1,
    ref: 1,
    typeId: 10,
    category: 1,
    isWallItem: false,
    stuffData: new LegacyDataType(),
    extra: 0,
    groupable: true,
    tradeable: true,
    recyclable: true,
    sellable: true,
    isRented: false,
    rentSeconds: -1,
    rentReceivedAt: 0,
    hasRentPeriodStarted: false,
    flatId: 0,
    locked: false,
};

const group: InventoryFurniGroup = {
    id: 1,
    typeId: 10,
    category: 1,
    stuffData: new LegacyDataType(),
    extra: 0,
    items: [ item ],
    hasUnseenItems: false,
};

const furniData = { id: 10, className: 'chair', fullName: 'chair', type: FurnitureTypeEnum.Floor, localizedName: 'Işıklı sandalye', originalName: 'Light Chair' } as IFurnitureData;

const passes = (text: string, name: string, nameLanguage: string | undefined, description = '', chestName = '') =>
    passInventoryFurniFilter('all', 'any', text, { group, furniData, name, nameLanguage, description, chestName });

void test('a Turkish name is matched in Turkish case, with the needle folded the same way', () => {
    // `I` folds to `ı` in Turkish: the plain needle `ışık` would not be found in `işikli`.
    assert.equal(passes('IŞIK', 'Işıklı sandalye', 'tr'), true);
    assert.equal(passes('İSTANBUL', 'İstanbul halısı', 'tr'), true);
    // The same name taken as not Turkish folds `I` to `i`.
    assert.equal(passes('ışık', 'Işıklı sandalye', undefined), false);
});

void test('the original name, the description and the chest name match with the plain needle', () => {
    assert.equal(passes('light', 'Işıklı sandalye', 'tr'), true);
    assert.equal(passes('cozy', 'Işıklı sandalye', 'tr', 'A cozy seat'), true);
    assert.equal(passes('treasure', 'Işıklı sandalye', 'tr', '', 'Treasure Chest'), true);
    assert.equal(passes('table', 'Işıklı sandalye', 'tr', 'A seat', 'Box'), false);
});

void test('no text lets everything through', () => {
    assert.equal(passes('', 'Anything', undefined), true);
});
