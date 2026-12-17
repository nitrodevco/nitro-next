/**
 * The marketplace of Habbo's build 116: the search's sixth value (the offer source), the
 * configuration's seven-field tail, offer type 5 (an emerald offer) in the search and the own offers,
 * and the private marketplace's ten packets under the port's own headers (7740 to 7744, the same id
 * both ways) and build 128's recall all (7745 out); the pure parts in `utils/marketplace.ts` (the
 * offer source, the public price line, the private pages in the catalogue index, the recipients of
 * an offer); and the private list's life over the real slice and commands
 * (`catalogMarketplaceCommands`) - asking for a list, the 15-second timers, buying, taking back and
 * build 128's recall all, search and sort, with their confirmations and pending requests, and the
 * answers - and a private offer made from the inventory (`inventoryMarketplaceCommands`). What a
 * private row shows is `packages/nitro-react/test/privateMarketplaceRows.test.ts`'s.
 *
 * Runs the real modules with the stores, the dialogs, the timers and the composers stubbed.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createLoader, loadModule } from './load-source.mjs';

/** What a module loaded in its own context handed back, as values of this one. */
const plain = value => JSON.parse(JSON.stringify(value));

const packets = new URL('../packages/nitro-packets/src/', import.meta.url);
const api = new URL('../packages/nitro-api/src/', import.meta.url);

// nitro-api's own readers of a stuff data block, a long and an int list, which the parsers import.
const apiLoad = createLoader();
const apiExternal = { '#api/communication': {}, '#api/communication/IMessageDataWrapper': {} };
const { GetObjectDataForFlags, GetObjectDataFromWrapper } = apiLoad(new URL('room/object/data/GetObjectDataForFlags.ts', api), apiExternal);
const { ReadLong } = apiLoad(new URL('communication/ReadLong.ts', api), apiExternal);
const { ParseInts } = apiLoad(new URL('communication/ParseInts.ts', api), apiExternal);
const { EvaWireDataWrapper } = apiLoad(new URL('communication/EvaWireDataWrapper.ts', api), apiExternal);
const { BinaryReader } = apiLoad(new URL('utils/BinaryReader.ts', api), apiExternal, { TextDecoder });

const packetLoad = createLoader();
const external = { '@nitrodevco/nitro-api': { GetObjectDataForFlags, GetObjectDataFromWrapper, ReadLong, ParseInts } };
const packet = path => packetLoad(new URL(`${path}.ts`, packets), external);
const { IncomingHeader } = packet('IncomingHeader');
const { OutgoingHeader } = packet('OutgoingHeader');
const { GetMarketplaceOffersComposer } = packet('outgoing/Marketplace/GetMarketplaceOffersComposer');
const { MarketplaceConfigurationMessage } = packet('incoming/Marketplace/MarketplaceConfigurationMessage');
const { MarketPlaceOffersMessage } = packet('incoming/Marketplace/MarketPlaceOffersMessage');
const { MarketPlaceOwnOffersMessage } = packet('incoming/Marketplace/MarketPlaceOwnOffersMessage');
const { PrivateMarketplaceOffersReceivedMessage } = packet('incoming/Marketplace/PrivateMarketplaceOffersReceivedMessage');
const { PrivateMarketplaceOffersSentMessage } = packet('incoming/Marketplace/PrivateMarketplaceOffersSentMessage');
const { PrivateMarketplaceMakeOfferResultMessage } = packet('incoming/Marketplace/PrivateMarketplaceMakeOfferResultMessage');
const { PrivateMarketplaceBuyResultMessage } = packet('incoming/Marketplace/PrivateMarketplaceBuyResultMessage');
const { PrivateMarketplaceCancelResultMessage } = packet('incoming/Marketplace/PrivateMarketplaceCancelResultMessage');
const { MakePrivateMarketplaceOfferComposer } = packet('outgoing/Marketplace/MakePrivateMarketplaceOfferComposer');
const { GetPrivateMarketplaceOffersReceivedComposer } = packet('outgoing/Marketplace/GetPrivateMarketplaceOffersReceivedComposer');
const { GetPrivateMarketplaceOffersSentComposer } = packet('outgoing/Marketplace/GetPrivateMarketplaceOffersSentComposer');
const { BuyPrivateMarketplaceOfferComposer } = packet('outgoing/Marketplace/BuyPrivateMarketplaceOfferComposer');
const { CancelPrivateMarketplaceOfferComposer } = packet('outgoing/Marketplace/CancelPrivateMarketplaceOfferComposer');

/** The server's bytes: big-endian ints, a string as its byte length (a short) then its UTF-8, a boolean as one byte. */
const int = value => (value >>> 0).toString(16).padStart(8, '0');
const str = (value) => {
    const bytes = Buffer.from(value, 'utf8');

    return bytes.length.toString(16).padStart(4, '0') + bytes.toString('hex');
};
const bool = value => (value ? '01' : '00');
const long = value => int(Math.floor(value / 4294967296)) + int(value % 4294967296);
/** A legacy stuff data block: format 0 and its string, or with the unique flag (256) its serial and series size after. */
const legacy = (text, unique) => (unique ? int(256) + str(text) + int(unique[0]) + int(unique[1]) : int(0) + str(text));

/** A packet body read by the client's own wrapper. */
const wire = (parts, header) => new EvaWireDataWrapper(header, new BinaryReader(Uint8Array.from(Buffer.from(parts.join(''), 'hex')).buffer));

await test('the private marketplace has the port\'s own headers, 7740 to 7744 the same id both ways, and 7745 out', () => {
    assert.equal(OutgoingHeader.MakePrivateMarketplaceOfferComposer, 7740);
    assert.equal(IncomingHeader.PrivateMarketplaceMakeOfferResultMessage, 7740);
    assert.equal(OutgoingHeader.GetPrivateMarketplaceOffersReceivedComposer, 7741);
    assert.equal(IncomingHeader.PrivateMarketplaceOffersReceivedMessage, 7741);
    assert.equal(OutgoingHeader.GetPrivateMarketplaceOffersSentComposer, 7742);
    assert.equal(IncomingHeader.PrivateMarketplaceOffersSentMessage, 7742);
    assert.equal(OutgoingHeader.BuyPrivateMarketplaceOfferComposer, 7743);
    assert.equal(IncomingHeader.PrivateMarketplaceBuyResultMessage, 7743);
    assert.equal(OutgoingHeader.CancelPrivateMarketplaceOfferComposer, 7744);
    assert.equal(IncomingHeader.PrivateMarketplaceCancelResultMessage, 7744);
    // Build 128's recall all, answered by the cancel result.
    assert.equal(OutgoingHeader.RecallAllPrivateMarketplaceOffersComposer, 7745);
});

await test('a search sends the price range, the text, the sort, the combine flag, then the offer source', () => {
    assert.deepEqual(plain(new GetMarketplaceOffersComposer({ minPrice: -1, maxPrice: 50, searchString: 'sofa', sortType: 3, combineUniques: false, offerSource: 2 }).compose()), [ -1, 50, 'sofa', 3, false, 2 ]);
});

const CONFIGURATION = [ bool(true), int(1), int(2), int(3), int(10), int(1000), int(48), int(7), int(1), int(-1), int(500) ];
const BASE = { isEnabled: true, commission: 1, tokenBatchPrice: 2, tokenBatchSize: 3, offerMinPrice: 10, offerMaxPrice: 1000, expirationHours: 48, averagePricePeriod: 7, sellingFeePercentage: 1, revenueLimit: -1, halfTaxLimit: 500 };

await test('the configuration\'s seven-field tail is read only when bytes remain, else false and zeros', () => {
    const plainServer = wire(CONFIGURATION, IncomingHeader.MarketplaceConfigurationMessage);

    assert.deepEqual(plain(new MarketplaceConfigurationMessage().parse(plainServer)), {
        ...BASE,
        emeraldSellingEnabled: false,
        emeraldOfferMinPrice: 0,
        emeraldOfferMaxPrice: 0,
        emeraldOfferLifetimeMinutes: 0,
        emeraldUnused: 0,
        emeraldSellingFeePercentage: 0,
        emeraldHalfTaxLimit: 0,
    });
    assert.equal(plainServer.bytesAvailable, false);

    const habbo = wire([ ...CONFIGURATION, bool(true), int(5), int(900), int(4320), int(30), int(2), int(800) ], IncomingHeader.MarketplaceConfigurationMessage);

    assert.deepEqual(plain(new MarketplaceConfigurationMessage().parse(habbo)), {
        ...BASE,
        emeraldSellingEnabled: true,
        emeraldOfferMinPrice: 5,
        emeraldOfferMaxPrice: 900,
        emeraldOfferLifetimeMinutes: 4320,
        emeraldUnused: 30,
        emeraldSellingFeePercentage: 2,
        emeraldHalfTaxLimit: 800,
    });
    assert.equal(habbo.bytesAvailable, false);
});

await test('a search\'s emerald offer (type 5) is a product code, the furni type id and its kind, and keeps its type; the next offer still lines up', () => {
    const wrapper = wire([
        int(2),
        // offer 11, open, type 5: `nft_sofa`, furni 300, a floor item; price, time left, average, count.
        ...[ int(11), int(1), int(5), str('nft_sofa'), int(300), int(1), int(40), int(60), int(35), int(2) ],
        // offer 12, open, type 4: furni 301, stuff data, used; then the trailing four.
        ...[ int(12), int(1), int(4), int(301), legacy('1'), bool(true), int(20), int(30), int(0), int(1) ],
        int(7),
    ], IncomingHeader.MarketPlaceOffersMessage);
    const { offers, totalItemsFound } = new MarketPlaceOffersMessage().parse(wrapper);

    assert.equal(wrapper.bytesAvailable, false);
    assert.equal(totalItemsFound, 7);
    // The sandbox's arrays are another realm's: spread before comparing.
    assert.deepEqual([ ...offers ].map(offer => [ offer.offerId, offer.furniType, offer.furniId, offer.productCode, offer.nftFurniKind, offer.price, offer.timeLeftMinutes, offer.averagePrice, offer.offerCount ]), [
        [ 11, 5, 300, 'nft_sofa', 1, 40, 60, 35, 2 ],
        [ 12, 1, 301, undefined, 0, 20, 30, 0, 1 ],
    ]);
    assert.equal(offers[0].stuffData, undefined);
    assert.deepEqual([ offers[1].isUsable, offers[1].isUsed, offers[1].stuffData.getLegacyString() ], [ true, true, '1' ]);
});

await test('an own emerald offer reads the same body, and a sold one its status time after the price, time left and average', () => {
    const wrapper = wire([
        int(150),
        int(2),
        // offer 21, sold, type 5: a wall item; price, time left, average, then the time it sold.
        ...[ int(21), int(2), int(5), str('nft_poster'), int(400), int(2), int(90), int(0), int(80), long(1700000000000) ],
        // offer 22, open, type 2: furni 401, its extra data; price, time left, average.
        ...[ int(22), int(1), int(2), int(401), str('7'), int(15), int(120), int(14) ],
    ], IncomingHeader.MarketPlaceOwnOffersMessage);
    const { offers, creditsWaiting } = new MarketPlaceOwnOffersMessage().parse(wrapper);

    assert.equal(wrapper.bytesAvailable, false);
    assert.equal(creditsWaiting, 150);
    assert.deepEqual([ ...offers ].map(offer => [ offer.offerId, offer.status, offer.furniType, offer.furniId, offer.productCode, offer.nftFurniKind, offer.extraData, offer.price, offer.statusTime ]), [
        [ 21, 2, 5, 400, 'nft_poster', 2, '', 90, 1700000000000 ],
        [ 22, 1, 2, 401, undefined, 0, '7', 15, NaN ],
    ]);
});

/** A private offer: recipient, seller, id, status, type, furni type id, the type's body, price, time left, average. */
const privateOffer = (recipient, seller, offerId, status, type, furniId, body, price, timeLeft, average) => [ int(recipient), int(seller), int(offerId), int(status), int(type), int(furniId), ...body, int(price), int(timeLeft), int(average) ];

await test('a private list: per offer the recipient, the seller, the id, status and type, the furni type id before the body, then price, time left and average', () => {
    const wrapper = wire([
        int(4),
        ...privateOffer(7, 8, 31, 1, 1, 500, [ legacy('2') ], 100, 0, 90),
        ...privateOffer(7, 8, 32, 2, 2, 501, [ str('12') ], 50, 0, 0),
        ...privateOffer(9, 7, 33, 1, 3, 502, [ int(4), int(100) ], 900, 0, 850),
        ...privateOffer(9, 7, 34, 1, 4, 503, [ legacy('0'), bool(false) ], 20, 0, 25),
    ], IncomingHeader.PrivateMarketplaceOffersReceivedMessage);
    const { offers } = new PrivateMarketplaceOffersReceivedMessage().parse(wrapper);

    assert.equal(wrapper.bytesAvailable, false);
    assert.deepEqual([ ...offers ].map(offer => [ offer.recipientUserId, offer.sellerUserId, offer.offerId, offer.status, offer.furniType, offer.furniId, offer.extraData, offer.price, offer.timeLeftMinutes, offer.averagePrice, offer.isUsable, offer.isUsed ]), [
        [ 7, 8, 31, 1, 1, 500, '', 100, 0, 90, false, false ],
        [ 7, 8, 32, 2, 2, 501, '12', 50, 0, 0, false, false ],
        [ 9, 7, 33, 1, 1, 502, '', 900, 0, 850, false, false ],
        [ 9, 7, 34, 1, 1, 503, '', 20, 0, 25, true, false ],
    ]);
    assert.equal(offers[0].stuffData.getLegacyString(), '2');
    assert.equal(offers[1].stuffData, undefined);
    assert.deepEqual([ offers[2].stuffData.uniqueNumber, offers[2].stuffData.uniqueSeries ], [ 4, 100 ]);

    // The sent list reads the same way.
    const sent = new PrivateMarketplaceOffersSentMessage().parse(wire([ int(1), ...privateOffer(9, 7, 35, 2, 2, 504, [ str('') ], 30, 0, 0) ], IncomingHeader.PrivateMarketplaceOffersSentMessage));

    assert.deepEqual([ ...sent.offers ].map(offer => [ offer.recipientUserId, offer.sellerUserId, offer.offerId, offer.status ]), [ [ 9, 7, 35, 2 ] ]);
});

await test('a private list with a type it does not know (an emerald offer) arrives empty, the rest unread', () => {
    const wrapper = wire([ int(2), ...privateOffer(7, 8, 31, 1, 1, 500, [ legacy('2') ], 100, 0, 90), int(7), int(8), int(36), int(1), int(5), int(600), str('nft_x') ], IncomingHeader.PrivateMarketplaceOffersReceivedMessage);

    assert.deepEqual(plain(new PrivateMarketplaceOffersReceivedMessage().parse(wrapper)), { offers: [] });
    assert.equal(wrapper.bytesAvailable, true);
});

await test('the private answers: a make-offer result, a buy result and its offer, the offers taken back and whether they were', () => {
    assert.deepEqual(plain(new PrivateMarketplaceMakeOfferResultMessage().parse(wire([ int(7) ], IncomingHeader.PrivateMarketplaceMakeOfferResultMessage))), { result: 7 });
    assert.deepEqual(plain(new PrivateMarketplaceBuyResultMessage().parse(wire([ int(4), int(31) ], IncomingHeader.PrivateMarketplaceBuyResultMessage))), { result: 4, offerId: 31 });
    assert.deepEqual(plain(new PrivateMarketplaceCancelResultMessage().parse(wire([ int(1), int(33), bool(true) ], IncomingHeader.PrivateMarketplaceCancelResultMessage))), { offerIds: [ 33 ], success: true });
});

await test('the private requests: the public make offer and the friend after it, nothing for the lists, the offer id to buy or take back', () => {
    assert.deepEqual(plain(new MakePrivateMarketplaceOfferComposer({ price: 25, furniType: 2, itemRefs: [ 101, 102 ], recipientUserId: 9 }).compose()), [ 25, 2, 2, 101, 102, 9 ]);
    assert.deepEqual(plain(new GetPrivateMarketplaceOffersReceivedComposer({}).compose()), []);
    assert.deepEqual(plain(new GetPrivateMarketplaceOffersSentComposer({}).compose()), []);
    assert.deepEqual(plain(new BuyPrivateMarketplaceOfferComposer({ offerId: 31 }).compose()), [ 31 ]);
    assert.deepEqual(plain(new CancelPrivateMarketplaceOfferComposer({ offerId: 33 }).compose()), [ 33 ]);
});

const loadSource = (path, dependencies, globals = {}) => loadModule(readFileSync(new URL(`../packages/${path}.ts`, import.meta.url), 'utf8'), (name) => {
    assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);

    return dependencies[name];
}, { Math, Array, Object, Number, Map, Set, String, WeakMap, ...globals });

const utils = loadSource('nitro-react/src/utils/marketplace', { '@nitrodevco/nitro-api': {}, '@nitrodevco/nitro-packets': {} });

/** Build 116's English for every key, but for the ones the hotel has here. */
const TEXTS = { 'catalog.marketplace.offer.credits': 'credits', 'roomItem.name.500': 'Throne' };
const localize = (key, fallback) => TEXTS[key] ?? fallback;

await test('the offer source: collectibles and furni are themselves, anything else every offer; its entries are English', () => {
    assert.deepEqual([ 0, 1, 2, 3, -1 ].map(utils.resolveMarketplaceOfferSource), [ 0, 1, 2, 0, 0 ]);
    assert.deepEqual(plain(utils.MARKETPLACE_OFFER_SOURCE_OPTIONS), [ 'All', 'Collectibles', 'Furni' ]);
});

await test('the public price line names its currency, emeralds for an emerald offer, and " - " for no average', () => {
    const offer = { price: 40, averagePrice: 35, furniType: 1 };

    assert.equal(utils.getMarketplacePublicPriceText(offer, localize), 'Price: 40 credits (Average: 35)');
    assert.equal(utils.getMarketplacePublicPriceText({ ...offer, furniType: 5, averagePrice: 0 }, localize), 'Price: 40 Emeralds (Average:  - )');
});

/** A catalogue node as the index packet has it. */
const node = (pageName, pageId, icon, children = [], visible = true) => ({ depth: 0, parent: undefined, visible, icon, pageId, pageName, localization: pageName, offerIds: [], children });

await test('the private pages join the first visible node holding marketplace_offers: after the offers, and either side of the sales page', () => {
    const offers = node('marketplace_offers', 10, 5);
    const sales = node('marketplace_my_sales', 11, 6);
    const shop = node('shop', 2, 1, [ node('frontpage', 3, 1), offers, node('help', 4, 1), sales, node('info', 5, 1) ]);
    const hidden = node('hidden', 20, 1, [ node('marketplace_offers', 21, 1) ], false);
    const root = node('root', -1, 0, [ hidden, node('empty', 30, 1), shop ]);

    assert.equal(utils.findPrivateMarketplaceParent(root), shop);
    assert.equal(utils.findPrivateMarketplaceParent(node('root', -1, 0, [ hidden ])), undefined, 'an invisible branch is passed over');

    const children = utils.withPrivateMarketplacePages(shop, localize);

    assert.deepEqual(children.map(child => [ child.pageName, child.pageId, child.icon, child.localization ]), [
        [ 'frontpage', 3, 1, 'frontpage' ],
        [ 'marketplace_offers', 10, 5, 'marketplace_offers' ],
        [ 'marketplace_private_for_me', -2, 5, 'Private for me' ],
        [ 'marketplace_my_sales', 11, 6, 'marketplace_my_sales' ],
        [ 'marketplace_my_private_offers', -3, 6, 'My private offers' ],
        [ 'help', 4, 1, 'help' ],
        [ 'info', 5, 1, 'info' ],
    ]);

    // Without a sales page (the client's typo is matched too), "My private offers" takes the offers' icon.
    const lone = utils.withPrivateMarketplacePages(node('shop', 2, 1, [ offers, node('help', 4, 1) ]), localize);

    assert.deepEqual(lone.map(child => [ child.pageName, child.icon ]), [ [ 'marketplace_offers', 5 ], [ 'marketplace_private_for_me', 5 ], [ 'marketplace_my_private_offers', 5 ], [ 'help', 1 ] ]);

    const typo = utils.withPrivateMarketplacePages(node('shop', 2, 1, [ node('martketplace_my_sales', 11, 6), offers ]), localize);

    assert.deepEqual(typo.map(child => child.pageName), [ 'marketplace_offers', 'marketplace_private_for_me', 'martketplace_my_sales', 'marketplace_my_private_offers' ]);

    assert.deepEqual([ -2, -3, -1, 0, 10 ].map(utils.isPrivateMarketplacePageId), [ true, true, false, false, false ]);
    assert.equal(utils.getPrivateMarketplacePage(-3).direction, 'sent');
});

const OFFER = { recipientUserId: 9, sellerUserId: 8, offerId: 31, status: 1, furniType: 1, furniId: 500, extraData: '', stuffData: undefined, price: 100, timeLeftMinutes: 0, averagePrice: 90, isUsable: false, isUsed: false };
const FRIENDS = { 8: { playerId: 8, name: 'bob' }, 12: { playerId: 12, name: 'Alice' }, 13: { playerId: 13, name: 'carl' } };

await test('a private offer as a marketplace offer: one of it on offer, its price and average', () => {
    const data = utils.createPrivateMarketplaceOfferData(OFFER);

    assert.deepEqual([ data.offerId, data.offerCount, data.price, data.averagePrice ], [ 31, 1, 100, 90 ]);
});

await test('the recipients are every friend by name', () => {
    assert.deepEqual(plain(utils.getMarketplaceRecipients(FRIENDS)).map(recipient => recipient.name), [ 'Alice', 'bob', 'carl' ].sort((a, b) => a.localeCompare(b)));
    assert.deepEqual(plain(utils.getMarketplaceRecipients(FRIENDS))[0], { id: 12, name: 'Alice' });
});

/** A composer stub that records its name and params. */
const composer = name => class {
    constructor(params) {
        this.name = name;
        this.params = params;
    }
};

const COMPOSERS = [
    'BuyMarketplaceOfferComposer',
    'BuyPrivateMarketplaceOfferComposer',
    'CancelAllMarketplaceOffersComposer',
    'CancelMarketplaceOfferComposer',
    'CancelPrivateMarketplaceOfferComposer',
    'ClearMarketplaceOwnHistoryComposer',
    'GetMarketplaceCanMakeOfferComposer',
    'GetMarketplaceItemStatsComposer',
    'GetMarketplaceOffersComposer',
    'GetMarketplaceOwnOffersComposer',
    'GetPrivateMarketplaceOffersReceivedComposer',
    'GetPrivateMarketplaceOffersSentComposer',
    'MakeOfferComposer',
    'MakePrivateMarketplaceOfferComposer',
    'RecallAllPrivateMarketplaceOffersComposer',
];
const packetStubs = Object.fromEntries(COMPOSERS.map(name => [ name, composer(name.replace('Composer', '')) ]));

/** Timers run by hand: `fireAll` runs every one still set, as if their time had come. */
const clock = () => {
    const timers = new Map();
    let next = 1;

    return {
        timers,
        setTimeout: (callback, ms) => {
            const id = next++;

            timers.set(id, { callback, ms });

            return id;
        },
        clearTimeout: id => timers.delete(id),
        fireAll: () => {
            for (const [ id, { callback } ] of [ ...timers ]) {
                timers.delete(id);
                callback();
            }
        },
    };
};

/** The catalogue store on the real marketplace slice, and the commands over it: a user with 500 credits and one friend, carl (9). */
const world = ({ credits = 500, safetyLocked = false } = {}) => {
    const slice = loadSource('nitro-react/src/context/catalog/store/CatalogMarketplaceSlice', { '@nitrodevco/nitro-packets': {}, zustand: {}, '#base/utils': utils });
    const state = {};
    const set = update => Object.assign(state, (typeof update === 'function') ? update(state) : update);

    Object.assign(state, slice.createCatalogMarketplaceSlice(set));

    const store = { getState: () => state };
    const log = { sent: [], alerts: [], confirms: [] };
    const user = { credits, accountSafetyLocked: safetyLocked, friends: { 9: { playerId: 9, name: 'carl' } } };
    const timers = clock();
    const systemState = {
        // A key the hotel has no text for and the code gives no English for reads as the key here.
        getLocalizationValue: (key, fallback = '') => localize(key, fallback || key),
        showAlert: (title, message) => log.alerts.push(`${title} | ${message}`),
        showConfirm: (title, message, onConfirm) => log.confirms.push({ title, message, onConfirm }),
    };

    const commands = loadSource('nitro-react/src/commands/catalog/catalogMarketplaceCommands', {
        '@nitrodevco/nitro-packets': packetStubs,
        zustand: {},
        '#base/context/catalog': {},
        '#base/context/communication': {},
        '#base/context/system': { systemStore: { getState: () => systemState } },
        '#base/context/user': { userStore: { getState: () => user } },
        '#base/utils': utils,
    }, { setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout });

    const send = item => log.sent.push(item.params && Object.keys(item.params).length ? `${item.name}:${JSON.stringify(item.params)}` : item.name);

    return { state, store, log, user, timers, commands, send };
};

const NOT_ENOUGH = 'catalog.alert.notenough.title | catalog.alert.notenough.credits.description';

await test('a search keeps its offer source, and a refresh sends it again', () => {
    const { store, log, commands, send } = world();

    commands.requestMarketplaceOffers(send, store, -1, -1, '', 3, true, 1);
    commands.refreshMarketplaceOffers(send, store);
    commands.requestMarketplaceOffers(send, store, -1, -1, '', 3);

    assert.deepEqual(log.sent, [
        'GetMarketplaceOffers:{"minPrice":-1,"maxPrice":-1,"searchString":"","sortType":3,"combineUniques":true,"offerSource":1}',
        'GetMarketplaceOffers:{"minPrice":-1,"maxPrice":-1,"searchString":"","sortType":3,"combineUniques":true,"offerSource":1}',
        'GetMarketplaceOffers:{"minPrice":-1,"maxPrice":-1,"searchString":"","sortType":3,"combineUniques":true,"offerSource":0}',
    ]);
});

await test('opening a private page asks for its list; only a list of that direction is shown, while the window is up', () => {
    const { state, store, log, timers, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'received');
    assert.deepEqual(log.sent, [ 'GetPrivateMarketplaceOffersReceived' ]);
    assert.deepEqual([ state.marketplacePrivateOpen, state.marketplacePrivateDirection, state.marketplacePrivateOffers, state.marketplacePrivateLoadFailed ], [ true, 'received', undefined, false ]);
    assert.deepEqual([ ...timers.timers.values() ].map(timer => timer.ms), [ 15000 ]);

    commands.onPrivateMarketplaceOffers(store, 'sent', [ OFFER ]);
    assert.equal(state.marketplacePrivateOffers, undefined);

    commands.onPrivateMarketplaceOffers(store, 'received', [ OFFER ]);
    assert.deepEqual(state.marketplacePrivateOffers, [ OFFER ]);
    assert.equal(timers.timers.size, 0, 'the list is no longer waited for');

    commands.closePrivateMarketplaceOffers(store);
    commands.onPrivateMarketplaceOffers(store, 'received', [ OFFER ]);
    assert.deepEqual([ state.marketplacePrivateOpen, state.marketplacePrivateOffers ], [ false, undefined ]);
});

await test('a list that does not come in 15 seconds fails; refresh asks again and a late list still shows', () => {
    const { state, store, log, timers, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'sent');
    timers.fireAll();
    assert.equal(state.marketplacePrivateLoadFailed, true);

    commands.requestPrivateMarketplaceOffers(send, store, 'sent');
    assert.equal(state.marketplacePrivateLoadFailed, false);
    assert.deepEqual(log.sent, [ 'GetPrivateMarketplaceOffersSent', 'GetPrivateMarketplaceOffersSent' ]);

    timers.fireAll();
    commands.onPrivateMarketplaceOffers(store, 'sent', []);
    assert.deepEqual([ state.marketplacePrivateLoadFailed, plain(state.marketplacePrivateOffers) ], [ false, [] ]);

    // Closing stops waiting for the list.
    commands.requestPrivateMarketplaceOffers(send, store, 'sent');
    commands.closePrivateMarketplaceOffers(store);
    assert.equal(timers.timers.size, 0);
});

await test('buying a received offer: the safety lock\'s alert, too few credits, else the confirmation, whose buy sends it once', () => {
    const locked = world({ safetyLocked: true });

    locked.commands.buyPrivateMarketplaceOffer(locked.store, utils.createPrivateMarketplaceOfferData(OFFER));
    assert.deepEqual(locked.log.alerts, [ 'Marketplace | Unlock your account to buy this offer.' ]);
    assert.equal(locked.state.marketplaceConfirmation, undefined);

    const poor = world({ credits: 99 });

    poor.commands.buyPrivateMarketplaceOffer(poor.store, utils.createPrivateMarketplaceOfferData(OFFER));
    assert.deepEqual(poor.log.alerts, [ NOT_ENOUGH ]);

    const { state, store, log, timers, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'received');
    commands.onPrivateMarketplaceOffers(store, 'received', [ OFFER ]);
    commands.buyPrivateMarketplaceOffer(store, utils.createPrivateMarketplaceOfferData(OFFER));

    const confirmation = state.marketplaceConfirmation;

    assert.deepEqual([ confirmation.type, confirmation.offer.offerId, confirmation.offer.offerCount, confirmation.privateListSerial ], [ 1, 31, 1, state.marketplacePrivateRenderSerial ]);

    commands.confirmPrivateMarketplacePurchase(send, store, 31, confirmation.privateListSerial);
    commands.confirmPrivateMarketplacePurchase(send, store, 31, confirmation.privateListSerial);
    assert.deepEqual(log.sent.slice(1), [ 'BuyPrivateMarketplaceOffer:{"offerId":31}' ]);
    assert.deepEqual(plain(state.marketplacePrivatePending), [ { key: 31, direction: 'received' } ]);

    // Nothing more is asked while it is pending.
    commands.buyPrivateMarketplaceOffer(store, utils.createPrivateMarketplaceOfferData(OFFER));
    assert.equal(state.marketplaceConfirmation, confirmation);
    assert.deepEqual([ ...timers.timers.values() ].map(timer => timer.ms), [ 15000 ]);
});

await test('a confirmation opened before the list was rebuilt, or once it closed, buys nothing', () => {
    const { state, store, log, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'received');
    commands.onPrivateMarketplaceOffers(store, 'received', [ OFFER ]);
    commands.buyPrivateMarketplaceOffer(store, utils.createPrivateMarketplaceOfferData(OFFER));

    const serial = state.marketplaceConfirmation.privateListSerial;

    commands.requestPrivateMarketplaceOffers(send, store, 'received');
    commands.onPrivateMarketplaceOffers(store, 'received', [ OFFER ]);
    commands.confirmPrivateMarketplacePurchase(send, store, 31, serial);
    assert.deepEqual(log.sent, [ 'GetPrivateMarketplaceOffersReceived', 'GetPrivateMarketplaceOffersReceived' ]);

    commands.buyPrivateMarketplaceOffer(store, utils.createPrivateMarketplaceOfferData(OFFER));
    commands.closePrivateMarketplaceOffers(store);
    commands.confirmPrivateMarketplacePurchase(send, store, 31, state.marketplaceConfirmation.privateListSerial);
    assert.equal(log.sent.length, 2);
});

await test('a buy\'s answer lets the offer go, says what went wrong, and asks for the received list again', () => {
    for (const [ result, alerts ] of [ [ 1, [] ], [ 4, [ NOT_ENOUGH ] ], [ 2, [ 'Marketplace | There was a problem processing your purchase. Please retry.' ] ] ]) {
        const { state, store, log, timers, commands, send } = world();

        commands.openPrivateMarketplaceOffers(send, store, 'received');
        commands.onPrivateMarketplaceOffers(store, 'received', [ OFFER ]);
        commands.buyPrivateMarketplaceOffer(store, utils.createPrivateMarketplaceOfferData(OFFER));
        commands.confirmPrivateMarketplacePurchase(send, store, 31, state.marketplaceConfirmation.privateListSerial);
        commands.onPrivateMarketplaceBuyResult(send, store, result, 31);

        assert.deepEqual(plain(state.marketplacePrivatePending), [], String(result));
        assert.deepEqual(log.alerts, alerts, String(result));
        assert.deepEqual(log.sent.slice(-1), [ 'GetPrivateMarketplaceOffersReceived' ], String(result));
        assert.deepEqual([ ...timers.timers.values() ].map(timer => timer.ms), [ 15000 ], 'only the list is waited for');
    }

    // An answer while the sent list is up asks for nothing.
    const { store, log, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'sent');
    commands.onPrivateMarketplaceBuyResult(send, store, 1, 31);
    assert.deepEqual(log.sent, [ 'GetPrivateMarketplaceOffersSent' ]);
});

await test('a pending offer whose answer does not come in 15 seconds is let go, and its list asked for again', () => {
    const { state, store, log, timers, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'received');
    commands.onPrivateMarketplaceOffers(store, 'received', [ OFFER ]);
    commands.buyPrivateMarketplaceOffer(store, utils.createPrivateMarketplaceOfferData(OFFER));
    commands.confirmPrivateMarketplacePurchase(send, store, 31, state.marketplaceConfirmation.privateListSerial);
    timers.fireAll();

    assert.deepEqual(plain(state.marketplacePrivatePending), []);
    assert.deepEqual(log.sent, [ 'GetPrivateMarketplaceOffersReceived', 'BuyPrivateMarketplaceOffer:{"offerId":31}', 'GetPrivateMarketplaceOffersReceived' ]);
});

await test('taking a sent offer back is confirmed first, sent on OK, and its answer lets it go and asks for the sent list again', () => {
    const { state, store, log, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'sent');
    commands.onPrivateMarketplaceOffers(store, 'sent', [ OFFER ]);
    commands.takeBackPrivateMarketplaceOffer(send, store, 31);
    assert.deepEqual(log.confirms.map(confirm => [ confirm.title, confirm.message ]), [ [ 'My private offers', 'Are you sure you want to recall this item from the marketplace?' ] ]);

    log.confirms[0].onConfirm();
    assert.deepEqual(log.sent.slice(1), [ 'CancelPrivateMarketplaceOffer:{"offerId":31}' ]);
    assert.deepEqual(plain(state.marketplacePrivatePending), [ { key: 31, direction: 'sent' } ]);

    // Nothing more while it is pending.
    commands.takeBackPrivateMarketplaceOffer(send, store, 31);
    assert.equal(log.confirms.length, 1);

    commands.onPrivateMarketplaceCancelResult(send, store, false, [ 31 ]);
    assert.deepEqual(plain(state.marketplacePrivatePending), []);
    assert.deepEqual(log.alerts, [ 'Marketplace | This private offer could not be cancelled.' ]);
    assert.deepEqual(log.sent.slice(-1), [ 'GetPrivateMarketplaceOffersSent' ]);

    // A confirmation answered after the list was rebuilt sends nothing.
    commands.onPrivateMarketplaceOffers(store, 'sent', [ OFFER ]);
    commands.takeBackPrivateMarketplaceOffer(send, store, 31);
    commands.requestPrivateMarketplaceOffers(send, store, 'sent');
    log.confirms.at(-1).onConfirm();
    assert.equal(log.sent.filter(entry => entry.startsWith('CancelPrivate')).length, 1);
});

/** `inventoryMarketplaceCommands` over a furni group of two, with the dialogs it opens kept as the client keeps them. */
const loadOfferCommands = () => {
    const items = [ { id: 1, ref: 101, isWallItem: false, sellable: true, stuffData: { uniqueNumber: 0 }, typeId: 7 }, { id: 2, ref: 102, isWallItem: false, sellable: true, stuffData: { uniqueNumber: 0 }, typeId: 7 } ];
    const group = { id: 5, items };
    const inventory = { furniGroups: [ group ], marketplaceOfferItems: undefined, marketplaceOfferGroupId: -1, marketplaceView: undefined, marketplaceConfiguration: {} };
    const released = [];
    const alerts = [];
    const sent = [];
    const fronted = [];
    let dialogs = [];
    let nextId = 1;
    const set = key => (value) => {
        inventory[key] = value;
    };
    const commands = loadSource('nitro-react/src/commands/inventory/inventoryMarketplaceCommands', {
        '@nitrodevco/nitro-packets': packetStubs,
        '#base/context/communication': {},
        '#base/context/inventory': {
            getSelectedFurniGroup: () => group,
            INVENTORY_FURNI_CATEGORY_POSTER: 6,
            inventoryStore: {
                getState: () => ({
                    ...inventory,
                    setFurniItemLocks: (ids, locked) => {
                        if (!locked) released.push(...ids);
                    },
                    setMarketplaceOfferItems: set('marketplaceOfferItems'),
                    setMarketplaceOfferGroupId: set('marketplaceOfferGroupId'),
                    setMarketplaceView: set('marketplaceView'),
                    setMarketplaceBuyingTokens: () => {},
                    setMarketplaceStatsRequest: () => {},
                }),
            },
        },
        '#base/context/system': {
            configInteger: (key, fallback) => fallback,
            systemDialogFrameId: id => `dialog-${id}`,
            systemStore: {
                getState: () => ({
                    dialogs,
                    getLocalizationValue: (key, fallback = '') => localize(key, fallback),
                    showAlert: (title, message) => alerts.push(`${title} | ${message}`),
                    showConfirm: (title, message, onConfirm, { onCancel }) => {
                        dialogs.push({ id: nextId, onConfirm, onCancel });

                        return nextId++;
                    },
                    closeDialog: (id) => {
                        dialogs = dialogs.filter(dialog => dialog.id !== id);
                    },
                    bringWindowToFront: id => fronted.push(id),
                }),
            },
        },
        '#base/context/user': { userStore: { getState: () => ({ friends: { 9: { playerId: 9, name: 'carl' } } }) } },
        '#base/utils': utils,
    });

    return {
        commands,
        inventory,
        released,
        alerts,
        sent,
        fronted,
        send: item => sent.push(`${item.name}:${JSON.stringify(item.params)}`),
        /** The confirmations open, as their ids. */
        openDialogs: () => dialogs.map(({ id }) => id),
        /** A press of the confirmation's OK: the dialog goes first, as `SystemDialogsView` closes it. */
        confirm: () => {
            const dialog = dialogs.pop();

            dialog.onConfirm();
        },
    };
};

await test('an offer made from the inventory: public without a recipient, private to a friend, refused for anyone else; the locks go each time', () => {
    const { commands, inventory, released, alerts, sent, send, confirm } = loadOfferCommands();
    const offer = (amount, recipientUserId) => {
        inventory.marketplaceOfferItems = inventory.furniGroups[0].items;
        inventory.marketplaceOfferGroupId = 5;
        commands.confirmMarketplaceOffer(send, 'sure?', 25, amount, recipientUserId);
        confirm();
    };

    offer(1, null);
    offer(2, 9);
    offer(2, 10);

    assert.deepEqual(sent, [
        'MakeOffer:{"price":25,"furniType":1,"itemRefs":[101]}',
        'MakePrivateMarketplaceOffer:{"price":25,"furniType":1,"itemRefs":[101,102],"recipientUserId":9}',
    ]);
    assert.deepEqual(alerts, [ 'Marketplace offer failed | Choose a friend to receive this offer.' ]);
    assert.deepEqual(released, [ 1, 2, 1, 2, 1, 2 ]);
});

await test('one offer at a time (build 137): selling again brings its confirmation to the front, and giving it up takes down all it had open', () => {
    const { commands, inventory, released, sent, fronted, send, openDialogs } = loadOfferCommands();

    commands.requestSelectedFurniSelling(send);
    commands.proceedMarketplaceOfferMaking(send, 1);

    assert.equal(inventory.marketplaceView.kind, 'make_offer');
    assert.equal(inventory.marketplaceOfferItems.length, 2);

    // Before its confirmation there is nothing to bring to the front.
    commands.requestSelectedFurniSelling(send);
    assert.deepEqual(fronted, []);

    commands.confirmMarketplaceOffer(send, 'sure?', 25, 1, null);
    commands.confirmMarketplaceOffer(send, 'sure?', 30, 1, null);
    assert.deepEqual(openDialogs(), [ 1 ]);

    commands.requestSelectedFurniSelling(send);
    assert.deepEqual(fronted, [ 'dialog-1' ]);
    assert.equal(sent.filter(item => item.startsWith('GetMarketplaceCanMakeOffer')).length, 1);

    // A second answer of the server's finds the items locked already.
    commands.proceedMarketplaceOfferMaking(send, 2);
    assert.deepEqual(released, []);

    commands.releaseMarketplaceOfferItems();
    assert.deepEqual(openDialogs(), []);
    assert.equal(inventory.marketplaceView, undefined);
    assert.deepEqual(released, [ 1, 2 ]);
    assert.equal(inventory.marketplaceOfferGroupId, -1);
});

await test('an answer that the user may not sell gives the offer up before it says why, and one no offer waits for is not read', () => {
    const { commands, inventory, alerts, send } = loadOfferCommands();

    commands.proceedMarketplaceOfferMaking(send, 2);
    assert.deepEqual(alerts, []);

    commands.requestSelectedFurniSelling(send);
    assert.equal(inventory.marketplaceOfferGroupId, 5);
    commands.proceedMarketplaceOfferMaking(send, 6);
    assert.equal(inventory.marketplaceOfferGroupId, -1);
    assert.equal(alerts.length, 1);
});

const SENT_OPEN = { ...OFFER, offerId: 41 };
const SENT_SOLD = { ...OFFER, offerId: 42, status: 2 };
const RECALL_TEXT = 'Take back all your open private offers, including offers outside this search?';

await test('128: recall all is confirmed, sent on OK, renders the list, and locks the sent rows and itself until its answer', () => {
    const { state, store, log, timers, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'sent');
    commands.onPrivateMarketplaceOffers(store, 'sent', [ SENT_OPEN, SENT_SOLD ]);
    assert.equal(commands.canRecallAllPrivateMarketplaceOffers(state.marketplacePrivateDirection, state.marketplacePrivateOffers, state.marketplacePrivatePending), true);

    commands.recallAllPrivateMarketplaceOffers(send, store);
    assert.deepEqual(log.confirms.map(confirm => [ confirm.title, confirm.message ]), [ [ 'My private offers', RECALL_TEXT ] ]);

    const serial = state.marketplacePrivateRenderSerial;

    log.confirms[0].onConfirm();
    assert.deepEqual(log.sent.slice(1), [ 'RecallAllPrivateMarketplaceOffers' ]);
    assert.deepEqual(plain(state.marketplacePrivatePending), [ { key: 'all', direction: 'sent' } ]);
    assert.equal(state.marketplacePrivateRenderSerial, serial + 1, 'the recall renders the list');
    assert.equal(commands.canRecallAllPrivateMarketplaceOffers(state.marketplacePrivateDirection, state.marketplacePrivateOffers, state.marketplacePrivatePending), false);
    assert.equal(commands.isPrivateMarketplaceRequestPending(state.marketplacePrivatePending, 'all'), true);

    // Nothing more - no recall, no take back - while it is pending.
    commands.recallAllPrivateMarketplaceOffers(send, store);
    commands.takeBackPrivateMarketplaceOffer(send, store, 41);
    assert.equal(log.confirms.length, 1);

    // A second OK on the same confirmation sends nothing.
    log.confirms[0].onConfirm();
    assert.equal(log.sent.filter(entry => entry === 'RecallAllPrivateMarketplaceOffers').length, 1);

    // The answer: every offer taken back, the lock gone, the sent list asked for again.
    commands.onPrivateMarketplaceCancelResult(send, store, true, [ 41 ]);
    assert.deepEqual(plain(state.marketplacePrivatePending), []);
    assert.deepEqual(log.alerts, []);
    assert.deepEqual(log.sent.slice(-1), [ 'GetPrivateMarketplaceOffersSent' ]);
    assert.deepEqual([ ...timers.timers.values() ].map(timer => timer.ms), [ 15000 ], 'only the list is waited for');
});

await test('128: a failed recall alerts cancel_failed; an unanswered one is let go after 15 seconds and the sent list asked for again', () => {
    const failed = world();

    failed.commands.openPrivateMarketplaceOffers(failed.send, failed.store, 'sent');
    failed.commands.onPrivateMarketplaceOffers(failed.store, 'sent', [ SENT_OPEN ]);
    failed.commands.recallAllPrivateMarketplaceOffers(failed.send, failed.store);
    failed.log.confirms[0].onConfirm();
    failed.commands.onPrivateMarketplaceCancelResult(failed.send, failed.store, false, []);
    assert.deepEqual(plain(failed.state.marketplacePrivatePending), []);
    assert.deepEqual(failed.log.alerts, [ 'Marketplace | This private offer could not be cancelled.' ]);

    const { state, store, log, timers, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'sent');
    commands.onPrivateMarketplaceOffers(store, 'sent', [ SENT_OPEN ]);
    commands.recallAllPrivateMarketplaceOffers(send, store);
    log.confirms[0].onConfirm();
    timers.fireAll();
    assert.deepEqual(plain(state.marketplacePrivatePending), []);
    assert.deepEqual(log.sent, [ 'GetPrivateMarketplaceOffersSent', 'RecallAllPrivateMarketplaceOffers', 'GetPrivateMarketplaceOffersSent' ]);
});

await test('128: recall all asks nothing outside the sent list, without an open offer, or while a take back is pending', () => {
    const received = world();

    received.commands.openPrivateMarketplaceOffers(received.send, received.store, 'received');
    received.commands.onPrivateMarketplaceOffers(received.store, 'received', [ OFFER ]);
    received.commands.recallAllPrivateMarketplaceOffers(received.send, received.store);
    assert.equal(received.log.confirms.length, 0);

    const sold = world();

    sold.commands.openPrivateMarketplaceOffers(sold.send, sold.store, 'sent');
    sold.commands.onPrivateMarketplaceOffers(sold.store, 'sent', [ SENT_SOLD ]);
    sold.commands.recallAllPrivateMarketplaceOffers(sold.send, sold.store);
    assert.equal(sold.log.confirms.length, 0);

    const { state, store, log, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'sent');
    commands.onPrivateMarketplaceOffers(store, 'sent', [ SENT_OPEN, { ...SENT_OPEN, offerId: 43 } ]);
    commands.takeBackPrivateMarketplaceOffer(send, store, 41);
    log.confirms[0].onConfirm();
    assert.equal(commands.canRecallAllPrivateMarketplaceOffers(state.marketplacePrivateDirection, state.marketplacePrivateOffers, state.marketplacePrivatePending), false);
    commands.recallAllPrivateMarketplaceOffers(send, store);
    assert.equal(log.confirms.length, 1);

    // A buy still pending from the received list does not lock the recall.
    const mixed = world();

    mixed.commands.openPrivateMarketplaceOffers(mixed.send, mixed.store, 'received');
    mixed.commands.onPrivateMarketplaceOffers(mixed.store, 'received', [ OFFER ]);
    mixed.commands.buyPrivateMarketplaceOffer(mixed.store, utils.createPrivateMarketplaceOfferData(OFFER));
    mixed.commands.confirmPrivateMarketplacePurchase(mixed.send, mixed.store, 31, mixed.state.marketplaceConfirmation.privateListSerial);
    mixed.commands.closePrivateMarketplaceOffers(mixed.store);
    mixed.commands.openPrivateMarketplaceOffers(mixed.send, mixed.store, 'sent');
    mixed.commands.onPrivateMarketplaceOffers(mixed.store, 'sent', [ SENT_OPEN ]);
    assert.deepEqual(plain(mixed.state.marketplacePrivatePending), [ { key: 31, direction: 'received' } ]);
    assert.equal(mixed.commands.canRecallAllPrivateMarketplaceOffers(mixed.state.marketplacePrivateDirection, mixed.state.marketplacePrivateOffers, mixed.state.marketplacePrivatePending), true);
});

await test('128: a recall confirmed after its window closed, even once another opened, sends nothing; a list arriving meanwhile does not stop it', () => {
    const { store, log, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'sent');
    commands.onPrivateMarketplaceOffers(store, 'sent', [ SENT_OPEN ]);
    commands.recallAllPrivateMarketplaceOffers(send, store);
    commands.closePrivateMarketplaceOffers(store);
    commands.openPrivateMarketplaceOffers(send, store, 'sent');
    commands.onPrivateMarketplaceOffers(store, 'sent', [ SENT_OPEN ]);
    log.confirms[0].onConfirm();
    assert.equal(log.sent.filter(entry => entry === 'RecallAllPrivateMarketplaceOffers').length, 0);

    commands.recallAllPrivateMarketplaceOffers(send, store);
    commands.requestPrivateMarketplaceOffers(send, store, 'sent');
    commands.onPrivateMarketplaceOffers(store, 'sent', [ SENT_OPEN ]);
    log.confirms[1].onConfirm();
    assert.equal(log.sent.filter(entry => entry === 'RecallAllPrivateMarketplaceOffers').length, 1);
});

await test('128: a take back is not asked, nor sent on OK, while the recall is pending', () => {
    const { store, log, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'sent');
    commands.onPrivateMarketplaceOffers(store, 'sent', [ SENT_OPEN, { ...SENT_OPEN, offerId: 43 } ]);
    commands.takeBackPrivateMarketplaceOffer(send, store, 41);
    commands.recallAllPrivateMarketplaceOffers(send, store);
    // The recall's confirmation is asked (no sent request is out yet), then OK'd: the take back's OK sends nothing after.
    log.confirms[1].onConfirm();
    log.confirms[0].onConfirm();
    assert.deepEqual(log.sent.slice(1), [ 'RecallAllPrivateMarketplaceOffers' ]);
});

await test('128: a search keeps the field trimmed and in lower case, a sort its entry; both render, and closing clears them', () => {
    const { state, store, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'received');

    const serial = state.marketplacePrivateRenderSerial;

    commands.searchPrivateMarketplaceOffers(store, '  Throne ');
    commands.sortPrivateMarketplaceOffers(store, 2);
    assert.deepEqual([ state.marketplacePrivateQuery, state.marketplacePrivateSort, state.marketplacePrivateRenderSerial ], [ 'throne', 2, serial + 2 ]);

    commands.closePrivateMarketplaceOffers(store);
    assert.deepEqual([ state.marketplacePrivateQuery, state.marketplacePrivateSort ], [ '', 0 ]);
});

await test('128: a search makes a buy confirmed afterwards buy nothing, as the rows were rendered again', () => {
    const { state, store, log, commands, send } = world();

    commands.openPrivateMarketplaceOffers(send, store, 'received');
    commands.onPrivateMarketplaceOffers(store, 'received', [ OFFER ]);
    commands.buyPrivateMarketplaceOffer(store, utils.createPrivateMarketplaceOfferData(OFFER));
    commands.searchPrivateMarketplaceOffers(store, 'throne');
    commands.confirmPrivateMarketplacePurchase(send, store, 31, state.marketplaceConfirmation.privateListSerial);
    assert.deepEqual(log.sent, [ 'GetPrivateMarketplaceOffersReceived' ]);
});
