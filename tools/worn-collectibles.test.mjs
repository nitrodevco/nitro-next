/**
 * The user infostand's `worn_collectibles` lines (`utils/wornCollectibles.ts`) against build 116's
 * `InfoStandUserView.updateBadges2`: the NFT avatar first, then each entry with a serial above zero
 * that a `figure_purchasable_set` furni names in its custom params, once per name and serial, with
 * the series size after it when there is one - and nothing for a blocked user's `null`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createLoader } from './load-source.mjs';

const FIGURE_PURCHASABLE_SET = 23;
const load = createLoader();
const { wornCollectibleLines } = load(
    new URL('../packages/nitro-react/src/utils/wornCollectibles.ts', import.meta.url),
    { '@nitrodevco/nitro-api': { FurnitureSpecialType: { FigurePurchasableSet: FIGURE_PURCHASABLE_SET } } },
);

const furni = (id, localizedName, customParams, specialType = FIGURE_PURCHASABLE_SET) => [ id, { id, localizedName, customParams, specialType } ];

const FLOOR_ITEMS = Object.fromEntries([
    furni(10, 'Golden Crown', '3501'),
    furni(11, 'Dragon Outfit', '3502, 3503 ,3504'),
    // Not clothing: its custom params name a set all the same.
    furni(12, 'Plain Chair', '3505', 1),
    furni(13, 'Later Crown', '3501'),
    furni(14, 'Unset Clothing', ''),
]);

const item = (figureSetId, serialNumber, seriesSize = 0) => ({ figureSetId, serialNumber, seriesSize });
const lines = (collectibles, floorItems = FLOOR_ITEMS) => [ ...wornCollectibleLines(collectibles, 'NFT Avatar', floorItems) ];

await test('nothing is listed for no collectibles: a blocked user, or a server that has not said', () => {
    assert.deepEqual(lines(null), []);
    assert.deepEqual(lines(undefined), []);
    assert.deepEqual(lines({ nftAvatarId: '', items: [] }), []);
});

await test('the NFT avatar is the first line, by its id', () => {
    assert.deepEqual(lines({ nftAvatarId: '4411', items: [] }), [ 'NFT Avatar #4411' ]);
    assert.deepEqual(lines({ nftAvatarId: '4411', items: [ item(3501, 12, 500) ] }), [ 'NFT Avatar #4411', 'Golden Crown #12/500' ]);
});

await test('an entry is listed by the clothing furni naming its set, with the series size when it has one', () => {
    assert.deepEqual(lines({ nftAvatarId: '', items: [ item(3501, 12, 500), item(3502, 7) ] }), [ 'Golden Crown #12/500', 'Dragon Outfit #7' ]);
});

await test('the custom params are a comma-separated list, each id trimmed and matched whole', () => {
    assert.deepEqual(lines({ nftAvatarId: '', items: [ item(3503, 1), item(3504, 2), item(350, 3), item(35, 4) ] }), [ 'Dragon Outfit #1', 'Dragon Outfit #2' ]);
});

await test('an entry without a serial, or whose set no clothing furni names, is skipped', () => {
    assert.deepEqual(lines({ nftAvatarId: '', items: [ item(3501, 0, 500), item(3501, -1), item(3505, 4), item(9999, 5) ] }), []);
});

await test('entries are told apart by name and serial: the first one stands, whatever the size of the next', () => {
    const collectibles = { nftAvatarId: '', items: [ item(3502, 7, 100), item(3503, 7, 250), item(3503, 8), item(3502, 8, 100) ] };

    assert.deepEqual(lines(collectibles), [ 'Dragon Outfit #7/100', 'Dragon Outfit #8' ]);
});

await test('of two furni naming a set, the lower id is the one named', () => {
    assert.deepEqual(lines({ nftAvatarId: '', items: [ item(3501, 3) ] }), [ 'Golden Crown #3' ]);
});
