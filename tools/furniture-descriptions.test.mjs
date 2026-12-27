/** `furni.descriptions.enabled`: the furni and product descriptions, empty unless the hotel sets it. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createStore } from 'zustand';

import { loadModule } from './load-source.mjs';

const read = path => readFileSync(new URL(`../packages/nitro-react/src/${path}.ts`, import.meta.url), 'utf8');

const { createSystemStore } = loadModule(read('context/system/store/SystemStore'), {
    '@nitrodevco/nitro-api': { FurnitureTypeEnum: { Floor: 's', Wall: 'i' } },
    zustand: { createStore },
    '#base/utils': { withFurnitureName: furniture => furniture },
    '#base/utils/configReader': loadModule(read('utils/configReader')),
    './HotelViewSlice': { createHotelViewSlice: () => ({}) },
    './SystemDialogsSlice': { createSystemDialogsSlice: () => ({}) },
    './ToolbarTransitionsSlice': { createToolbarTransitionsSlice: () => ({}) },
    './WindowRegistry': {},
});

/** The floor item, wall item and product a hotel with this config ends up with, as `[ name, description ]`. */
const load = (config) => {
    const store = createSystemStore();
    const state = store.getState();

    state.setConfig(config);
    state.parseFloorItems([ { id: 1, classname: 'hc25_5', name: 'Lamp', description: 'A lamp' } ]);
    state.parseWallItems([ { id: 2, classname: 'window', name: 'Window', description: 'A window' } ]);
    state.parseProductData([ { code: 'hc25_5', name: 'Lamp', description: 'A lamp' } ]);

    const { floorItems, wallItems, productData } = store.getState();

    return JSON.stringify([
        [ floorItems[1].localizedName, floorItems[1].description ],
        [ wallItems[2].localizedName, wallItems[2].description ],
        [ productData.hc25_5.name, productData.hc25_5.description ],
    ]);
};

await test('without the flag the names are kept and the descriptions are empty', () => {
    for (const config of [ {}, { 'furni.descriptions.enabled': false }, { 'furni.descriptions.enabled': 'false' } ]) assert.equal(load(config), JSON.stringify([ [ 'Lamp', '' ], [ 'Window', '' ], [ 'Lamp', '' ] ]));
});

await test('with the flag the descriptions are the gamedata\'s', () => {
    for (const value of [ true, 'true', '1' ]) assert.equal(load({ 'furni.descriptions.enabled': value }), JSON.stringify([ [ 'Lamp', 'A lamp' ], [ 'Window', 'A window' ], [ 'Lamp', 'A lamp' ] ]));
});
