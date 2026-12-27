import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { IPrivateMarketplaceOffer } from '@nitrodevco/nitro-packets';

import { createPrivateMarketplaceTexts, getPrivateMarketplaceButton, getPrivateMarketplaceRows, getPrivateMarketplaceStatusText } from '../../src/views/catalog/page/widgets/privateMarketplaceRows';

/** The hotel's texts here: two furni, and one key the hotel answers with itself. */
const TEXTS: Record<string, string> = {
    'roomItem.name.500': 'Throne',
    'roomItem.desc.500': 'A seat for royalty',
    'roomItem.name.502': 'Lamp',
    'roomItem.desc.502': 'Glows',
    'shop.marketplace.offered_by.label': 'shop.marketplace.offered_by.label',
};

/**
 * `SystemStore.getLocalizationValue`: the text with its `%name%` filled, `defaultValue` for a key with
 * no text - unless there are parameters, when the key comes back filled (`registerParameter`).
 */
const translate = (texts: Record<string, string>) => (key: string, defaultValue: string = '', replacements?: Record<string, string>) => {
    const raw = texts[key] ?? (replacements ? key : undefined);

    if (raw === undefined) return defaultValue;

    return Object.entries(replacements ?? {}).reduce((text, [ name, value ]) => text.replaceAll(`%${name}%`, value), raw);
};

const texts = createPrivateMarketplaceTexts(translate(TEXTS));

const offer = (offerId: number, furniId: number, price: number, changes: Partial<IPrivateMarketplaceOffer> = {}): IPrivateMarketplaceOffer => ({
    recipientUserId: 9,
    sellerUserId: 8,
    offerId,
    status: 1,
    furniType: 1,
    furniId,
    extraData: '',
    stuffData: undefined,
    price,
    timeLeftMinutes: 90,
    averagePrice: 0,
    isUsable: false,
    isUsed: false,
    ...changes,
});

const FRIENDS = { 8: { name: 'Bobbie' }, 12: { name: 'Carla' } };
const OFFERS = [
    offer(31, 500, 40),
    offer(32, 501, 15, { sellerUserId: 12 }),
    offer(33, 502, 90, { sellerUserId: 77 }),
    offer(34, 500, 15),
];

const ids = (rows: { offer: IPrivateMarketplaceOffer }[]) => rows.map(row => row.offer.offerId);
const received = (query: string, sort = 0, offers = OFFERS) => getPrivateMarketplaceRows(offers, 'received', query, sort, FRIENDS, {}, texts);

void test('build 128\'s text reads the fallback for a key the hotel lacks or answers with itself; r4 fills the hotel\'s text or the fallback', () => {
    const hotel = createPrivateMarketplaceTexts(translate({ 'a.key': 'Hotel', 'own.key': 'own.key', 'count.key': '%count% found' }));

    assert.equal(hotel.text('a.key', 'English'), 'Hotel');
    assert.equal(hotel.text('missing.key', 'English'), 'English');
    assert.equal(hotel.text('own.key', 'English'), 'English');
    assert.equal(hotel.textWith('count.key', 'Found %count% items', 'count', '3'), '3 found');
    assert.equal(hotel.textWith('missing.key', 'Found %count% items, %count% in all', 'count', '3'), 'Found 3 items, 3 in all');
    // A value is put in as it is: `$&` is no replacement pattern there.
    assert.equal(hotel.textWith('missing.key', 'Habbo #%id%', 'id', '$&'), 'Habbo #$&');
});

void test('with no search every offer is listed; a search matches the furni\'s name, its description or the other user\'s name', () => {
    assert.deepEqual(ids(received('')), [ 31, 32, 33, 34 ]);
    // The name as the row shows it.
    assert.deepEqual(ids(received('throne')), [ 31, 34 ]);
    // The description, which the row does not show.
    assert.deepEqual(ids(received('royalty')), [ 31, 34 ]);
    // A friend's name, and the stand-in names of a furni and a user the client has no name for.
    assert.deepEqual(ids(received('carla')), [ 32 ]);
    assert.deepEqual(ids(received('furniture #501')), [ 32 ]);
    assert.deepEqual(ids(received('habbo #77')), [ 33 ]);
    // Across the parts: "<name> <description> <user>".
    assert.deepEqual(ids(received('glows habbo')), [ 33 ]);
    assert.deepEqual(ids(received('nothing like it')), []);
});

void test('the sent list searches the recipient\'s name, not the seller\'s', () => {
    const sent = getPrivateMarketplaceRows([ offer(41, 500, 10, { recipientUserId: 12 }), offer(42, 500, 10) ], 'sent', 'carla', 0, FRIENDS, {}, texts);

    assert.deepEqual(ids(sent), [ 41 ]);
    assert.deepEqual(ids(getPrivateMarketplaceRows([ offer(41, 500, 10, { recipientUserId: 12 }) ], 'sent', 'bobbie', 0, FRIENDS, {}, texts)), []);
});

void test('price_sort orders the received list: 1 the dearest first, 2 the cheapest, 0 the server\'s order; ties keep it', () => {
    assert.deepEqual(ids(received('', 0)), [ 31, 32, 33, 34 ]);
    assert.deepEqual(ids(received('', 1)), [ 33, 31, 32, 34 ]);
    assert.deepEqual(ids(received('', 2)), [ 32, 34, 31, 33 ]);
    // Sorted, then searched.
    assert.deepEqual(ids(received('throne', 2)), [ 34, 31 ]);
    // The offers handed in are left as they were.
    assert.deepEqual(OFFERS.map(entry => entry.offerId), [ 31, 32, 33, 34 ]);
});

void test('the sent list is never sorted', () => {
    assert.deepEqual(ids(getPrivateMarketplaceRows(OFFERS, 'sent', '', 1, FRIENDS, {}, texts)), [ 31, 32, 33, 34 ]);
    assert.deepEqual(ids(getPrivateMarketplaceRows(OFFERS, 'sent', '', 2, FRIENDS, {}, texts)), [ 31, 32, 33, 34 ]);
});

void test('a row says who the offer is from or to after build 128\'s label, its price, and an open offer\'s time left', () => {
    const [ throne, unknown ] = received('', 0, [ offer(31, 500, 40, { timeLeftMinutes: 125 }), offer(35, 503, 7, { sellerUserId: 77, status: 2, timeLeftMinutes: 0 }) ]);

    // The hotel answers `offered_by.label` with its key, so the English stands.
    assert.deepEqual([ throne.name, throne.description, throne.price, throne.timeLeft ], [ 'Throne', 'Offered by: Bobbie', 'Price: 40 Credits', 'Time left: 2 h 5 min' ]);
    assert.deepEqual([ unknown.name, unknown.description, unknown.timeLeft ], [ 'Furniture #503', 'Offered by: Habbo #77', undefined ]);
    assert.equal(received('', 0, [ offer(36, 500, 1, { timeLeftMinutes: 0 }) ])[0].timeLeft, 'Time left: 1 min');
    assert.equal(getPrivateMarketplaceRows([ offer(37, 500, 1, { recipientUserId: 12 }) ], 'sent', '', 0, FRIENDS, {}, texts)[0].description, 'Offered to: Carla');

    const hotel = createPrivateMarketplaceTexts(translate({ 'catalog.marketplace.offer.time_left': 'Noch %time%', 'friendlytime.hours': '%amount% Std.', 'friendlytime.minutes': '%amount% Min.' }));

    assert.equal(getPrivateMarketplaceRows([ offer(38, 500, 1, { timeLeftMinutes: 61 }) ], 'received', '', 0, FRIENDS, {}, hotel)[0].timeLeft, 'Noch 1 Std. 1 Min.');
});

void test('a row\'s button: buy or take back while open, disabled while pending; sold, or expired for anything else', () => {
    const button = (status: number, direction: 'received' | 'sent', pending = false) => getPrivateMarketplaceButton(offer(31, 500, 40, { status }), direction, pending, texts);

    assert.deepEqual(button(1, 'received'), { caption: 'Buy', disabled: false, action: 'buy' });
    assert.deepEqual(button(1, 'sent'), { caption: 'Take back', disabled: false, action: 'take_back' });
    assert.deepEqual(button(1, 'sent', true), { caption: 'Take back', disabled: true, action: 'take_back' });
    assert.deepEqual(button(2, 'sent'), { caption: 'Sold', disabled: true, action: undefined });
    assert.deepEqual(button(3, 'received'), { caption: 'Expired', disabled: true, action: undefined });
});

void test('the status: failed, loading, how many rows the search left, or none', () => {
    assert.equal(getPrivateMarketplaceStatusText(true, undefined, 0, texts), 'Could not load offers. Try Refresh.');
    assert.equal(getPrivateMarketplaceStatusText(false, undefined, 0, texts), 'Loading…');
    assert.equal(getPrivateMarketplaceStatusText(false, OFFERS, 2, texts), 'Found 2 items');
    assert.equal(getPrivateMarketplaceStatusText(false, OFFERS, 0, texts), 'No items found');
});
