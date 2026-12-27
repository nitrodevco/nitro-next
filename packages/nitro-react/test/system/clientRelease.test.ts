/**
 * The hotel's file of a built client (`scripts/client-release.ts`): what a page that loads it gives
 * the client, and the record a server reads to put its own in its place.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import stock from '../../../nitro-packets/packet-manifest.json';
import { clientRecord, HOTEL_PACKETS_MODULE, hotelFile } from '../../scripts/client-release';

/** What the client reads as its manifest on a page that ran `scripts` first. */
const packetsOf = (...scripts: string[]): unknown => {
    const page: Record<string, unknown> = {};

    for (const script of scripts) runInNewContext(script, page);

    return runInNewContext(`(() => {${HOTEL_PACKETS_MODULE.replace('export default', 'return')}})()`, page);
};

void test('the client reads the manifest the hotel\'s file holds, its key included', () => {
    const hotels = { ...stock, revision: 'TURBO-1', encryption: { modulus: 'c0ffee', exponent: '10001' } };

    assert.equal(JSON.stringify(packetsOf(hotelFile(stock).source)), JSON.stringify(stock));
    assert.equal(JSON.stringify(packetsOf(hotelFile(hotels).source)), JSON.stringify(hotels));
});

void test('a page whose hotel file did not load stops, and does not go on with other ids', () => {
    assert.throws(() => packetsOf(), /The hotel's packet ids did not load/);
});

void test('other ids are another file, so a cached one is never taken for them', () => {
    assert.match(hotelFile(stock).fileName, /^assets\/hotel-[0-9a-f]{16}\.js$/);
    assert.equal(hotelFile({ ...stock }).fileName, hotelFile(stock).fileName);
    assert.notEqual(hotelFile({ ...stock, revision: 'TURBO-1' }).fileName, hotelFile(stock).fileName);
});

void test('the record names the file to replace and every packet the client has', () => {
    const record = clientRecord('abc123', stock);

    assert.equal(record.build, 'abc123');
    assert.equal(record.hotel, hotelFile(stock).fileName);
    assert.deepEqual(new Set(record.incoming), new Set(Object.keys(stock.incoming)));
    assert.deepEqual(new Set(record.outgoing), new Set(Object.keys(stock.outgoing)));
});
