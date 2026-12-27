import assert from 'node:assert/strict';
import { test } from 'node:test';

import { IMessageDataWrapper } from '@nitrodevco/nitro-api';
import { FurniRecolorUpdateMessage, RecolorFurnitureComposer } from '@nitrodevco/nitro-packets';

import { createRecolorableStuffData, getRecolorableColors, recolorableExtraParam } from '../../src/utils/recolorablePalette';

/** A wrapper over typed values, as the client's `IMessageDataWrapper` reads them. */
const wrapperOf = (values: number[]) => {
    const queue = [ ...values ];

    return {
        readInt: () => queue.shift(),
        readShort: () => queue.shift(),
        get remaining() { return queue.length; },
    } as unknown as IMessageDataWrapper & { remaining: number };
};

void test('FurniRecolorUpdate reads each entry as furni ids then three shorts (_-X2a / RecolorUpdateData)', () => {
    const wrapper = wrapperOf([ 2, 2, 10, 11, 255, 54, 0, 1, 12, 18, 52, 86 ]);

    assert.deepEqual(new FurniRecolorUpdateMessage().parse(wrapper), {
        updates: [
            { objectIds: [ 10, 11 ], red: 255, green: 54, blue: 0 },
            { objectIds: [ 12 ], red: 18, green: 52, blue: 86 },
        ],
    });
    assert.equal(wrapper.remaining, 0);
});

void test('RecolorFurniture sends furni, scope and the colour as three channels (RecolorFurnitureMessageComposer)', () => {
    assert.deepEqual(new RecolorFurnitureComposer({ objectId: 10, scope: 2, color: 0xff3600 }).compose(), [ 10, 2, 255, 54, 0 ]);
});

void test('a class takes its palette from palette_to_furni, else the default one (_-xw.getColors)', () => {
    const config = {
        'recolorable_bc.palette_to_furni': 'letters=bc_alpha1_a_recolorable, bc_alpha1_b_recolorable;broken',
        'recolorable_bc.palette.default': 'FF3600, 123456,zzzzzz,ffffff',
        'recolorable_bc.palette.letters': '00FFCC',
    };
    const configString = key => config[key] ?? '';

    assert.deepEqual(getRecolorableColors(configString, 'bc_block_0_recolorable'), [ 0xff3600, 0x123456, 0xffffff ]);
    assert.deepEqual(getRecolorableColors(configString, 'bc_alpha1_b_recolorable'), [ 0x00ffcc ]);
    assert.deepEqual(getRecolorableColors(() => '', 'bc_block_0_recolorable'), []);
});

void test('the catalogue palette colour is placed as r,g,b with state 0 (RecolorableFurnitureCatalogWidget)', () => {
    assert.equal(recolorableExtraParam(0xff3600), '255,54,0');
    assert.deepEqual(createRecolorableStuffData('255,54,0').data, { state: '0', r: '255', g: '54', b: '0' });
});
