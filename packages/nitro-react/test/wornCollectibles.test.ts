/**
 * `utils/wornCollectibles`: build 128's worn collectibles on the user infostand. The clothing
 * `InfoStandUserView.updateBadges2` lists - each entry with a serial above zero that a
 * `figure_purchasable_set` furni names in its custom params, once per name and serial - the cards
 * `UnknownClass_16f02a.open` fills for each badge, `update`'s cut of the NFT token, and where `open`
 * puts the cards.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FurnitureSpecialType, IAvatarCollectible, IAvatarCollectibles, IFurnitureData } from '@nitrodevco/nitro-api';

import { placeWornCollectibleCards, wornCollectibleCards, WornCollectibleCardsPlacement, WornCollectibleItem, wornCollectibleItems, wornNftSerialCaption } from '../src/utils/wornCollectibles';

const furni = (id: number, localizedName: string, customParams: string, specialType: number = FurnitureSpecialType.FigurePurchasableSet): [ number, IFurnitureData ] => [ id, { id, localizedName, customParams, specialType } as IFurnitureData ];

const FLOOR_ITEMS: Record<number, IFurnitureData> = Object.fromEntries([
    furni(10, 'Golden Crown', '3501'),
    furni(11, 'Dragon Outfit', '3502, 3503 ,3504'),
    // Not clothing: its custom params name a set all the same.
    furni(12, 'Plain Chair', '3505', 1),
    furni(13, 'Later Crown', '3501'),
    furni(14, 'Unset Clothing', ''),
]);

const item = (figureSetId: number, serialNumber: number, seriesSize = 0): IAvatarCollectible => ({ figureSetId, serialNumber, seriesSize });
const worn = (items: IAvatarCollectible[], nftAvatarId = ''): IAvatarCollectibles => ({ nftAvatarId, items });
const listed = (collectibles: IAvatarCollectibles | null | undefined) => wornCollectibleItems(collectibles, FLOOR_ITEMS).map(entry => `${entry.furniId}:${entry.name}:${entry.serial}:${entry.size}`);

void test('nothing is listed for no collectibles: a blocked user, or a server that has not said', () => {
    assert.deepEqual(listed(null), []);
    assert.deepEqual(listed(undefined), []);
    assert.deepEqual(listed(worn([])), []);
});

void test('the NFT avatar is not an item: its token goes to its own badge', () => {
    assert.deepEqual(listed(worn([], '4411')), []);
    assert.deepEqual(listed(worn([ item(3501, 12, 500) ], '4411')), [ '10:Golden Crown:12:500' ]);
});

void test('an entry is listed as the clothing furni naming its set, with its serial and series size', () => {
    assert.deepEqual(listed(worn([ item(3501, 12, 500), item(3502, 7) ])), [ '10:Golden Crown:12:500', '11:Dragon Outfit:7:0' ]);
});

void test('the custom params are a comma-separated list, each id trimmed and matched whole', () => {
    assert.deepEqual(listed(worn([ item(3503, 1), item(3504, 2), item(350, 3), item(35, 4) ])), [ '11:Dragon Outfit:1:0', '11:Dragon Outfit:2:0' ]);
});

void test('an entry without a serial, or whose set no clothing furni names, is skipped', () => {
    assert.deepEqual(listed(worn([ item(3501, 0, 500), item(3501, -1), item(3505, 4), item(9999, 5) ])), []);
});

void test('entries are told apart by name and serial: the first one stands, whatever the size of the next', () => {
    assert.deepEqual(listed(worn([ item(3502, 7, 100), item(3503, 7, 250), item(3503, 8), item(3502, 8, 100) ])), [ '11:Dragon Outfit:7:100', '11:Dragon Outfit:8:0' ]);
});

void test('of two furni naming a set, the lower id is the one named', () => {
    assert.deepEqual(listed(worn([ item(3501, 3) ])), [ '10:Golden Crown:3:0' ]);
});

const ITEMS: WornCollectibleItem[] = [
    { furniId: 10, name: 'Golden Crown', serial: 12, size: 500 },
    { furniId: 11, name: 'Dragon Outfit', serial: 7, size: 0 },
];

void test('the NFT badge opens one card, the label and the token, with no furni', () => {
    assert.deepEqual(wornCollectibleCards('nft', '4411', ITEMS, 'NFT Avatar'), [ { name: 'NFT Avatar', serial: '#4411' } ]);
});

void test('the LTD badge opens a card per item: "serial / size", or the serial alone without a size', () => {
    assert.deepEqual(wornCollectibleCards('ltd', '4411', ITEMS, 'NFT Avatar'), [
        { name: 'Golden Crown', serial: '12 / 500', furniId: 10 },
        { name: 'Dragon Outfit', serial: '7', furniId: 11 },
    ]);
    assert.deepEqual(wornCollectibleCards('ltd', '', [ { furniId: 10, name: 'Golden Crown', serial: 3, size: -1 } ], 'NFT Avatar'), [ { name: 'Golden Crown', serial: '3', furniId: 10 } ]);
});

void test('the token is cut to its first three characters once its text is wider than the field less 4', () => {
    // 5 per character, the field 44 wide: 40 is the most that is not cut.
    const widthOf = (text: string) => text.length * 5;

    assert.equal(wornNftSerialCaption('1234567', widthOf, 44), '#1234567');
    assert.equal(wornNftSerialCaption('12345678', widthOf, 44), '#123…');
    assert.equal(wornNftSerialCaption('0xABCDEF0123', widthOf, 44), '#0xA…');
});

const place = (overrides: Partial<WornCollectibleCardsPlacement>) => placeWornCollectibleCards({
    borderLeft: 1000,
    borderRight: 1190,
    triggerTop: 500,
    triggerHeight: 18,
    width: 184,
    height: 48,
    desktopWidth: 1200,
    desktopHeight: 800,
    ...overrides,
});

void test('the cards open 4 left of the border, centred on the badge, rounded', () => {
    assert.deepEqual(place({}), { x: 812, y: 485 });
    // (24 - 51) / 2 = -13.5, rounded up.
    assert.deepEqual(place({ triggerHeight: 24, height: 51 }), { x: 812, y: 487 });
});

void test('without room on the left they open 4 right of the border, kept on the desktop', () => {
    assert.deepEqual(place({ borderLeft: 187, borderRight: 377 }), { x: 381, y: 485 });
    assert.deepEqual(place({ borderLeft: 188, borderRight: 377 }), { x: 0, y: 485 });
    assert.deepEqual(place({ borderLeft: 100, borderRight: 1100 }), { x: 1016, y: 485 });
});

void test('the cards stay on the desktop vertically', () => {
    assert.deepEqual(place({ triggerTop: 5 }), { x: 812, y: 0 });
    assert.deepEqual(place({ triggerTop: 790 }), { x: 812, y: 752 });
    // Taller than the desktop: at its top.
    assert.deepEqual(place({ height: 900 }), { x: 812, y: 0 });
});
