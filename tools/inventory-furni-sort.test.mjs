/**
 * The furni page's `sort.options` (`InventoryFurniFilterSlice.compareInventoryFurniGroups`) against
 * build 116's `FurniGridView.compareItems`: groups with unseen items first in every order, then by
 * when the group was made, how many items it holds or its name - a count's ties by name.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createLoader } from './load-source.mjs';

const load = createLoader();
const stub = new Proxy({}, { get: () => () => undefined });
const { compareInventoryFurniGroups, INVENTORY_FURNI_SORTS } = load(
    new URL('../packages/nitro-react/src/context/inventory/store/InventoryFurniFilterSlice.ts', import.meta.url),
    {
        '@nitrodevco/nitro-api': stub,
        './InventoryFurniGroup': stub,
        '#base/utils/furnitureNames': load(new URL('../packages/nitro-react/src/utils/furnitureNames.ts', import.meta.url)),
    },
);

const group = (name, sequence, itemCount, hasUnseenItems = false) => ({ name, sequence, itemCount, hasUnseenItems });

const GROUPS = [
    group('Chair', 1, 3),
    group('apple', 2, 1),
    group('Bed', 3, 3),
    group('Zebra rug', 4, 7),
];

const sorted = (sort, groups = GROUPS) => [ ...groups ].sort((a, b) => compareInventoryFurniGroups(sort, a, b)).map(entry => entry.name);

await test('the menu lists the seven orders of build 116, the model\'s own first', () => {
    assert.deepEqual(Array.from(INVENTORY_FURNI_SORTS, ([ id ]) => id), [ 'classic', 'newest', 'oldest', 'most_owned', 'least_owned', 'name_az', 'name_za' ]);
});

await test('newest and oldest go by when the group was made', () => {
    assert.deepEqual(sorted('newest'), [ 'Zebra rug', 'Bed', 'apple', 'Chair' ]);
    assert.deepEqual(sorted('oldest'), [ 'Chair', 'apple', 'Bed', 'Zebra rug' ]);
});

await test('most and least owned go by the item count, ties by name', () => {
    assert.deepEqual(sorted('most_owned'), [ 'Zebra rug', 'Bed', 'Chair', 'apple' ]);
    assert.deepEqual(sorted('least_owned'), [ 'apple', 'Bed', 'Chair', 'Zebra rug' ]);
});

await test('the names compare without their case', () => {
    assert.deepEqual(sorted('name_az'), [ 'apple', 'Bed', 'Chair', 'Zebra rug' ]);
    assert.deepEqual(sorted('name_za'), [ 'Zebra rug', 'Chair', 'Bed', 'apple' ]);
});

await test('a group with unseen items comes first in every order', () => {
    const groups = [ ...GROUPS, group('Mystery box', 0, 1, true) ];

    for (const [ sort ] of INVENTORY_FURNI_SORTS) {
        if (sort === 'classic') continue;

        assert.equal(sorted(sort, groups)[0], 'Mystery box', sort);
    }
});
