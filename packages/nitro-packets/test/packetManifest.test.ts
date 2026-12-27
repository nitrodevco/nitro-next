import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';

import manifest from '../packet-manifest.json';
import { checkPacketManifest, fetchPacketManifest, finishedUrl, packetManifestSource, reportBuildFinished, reportsWhenBuilt, sendRelease } from '../scripts/packet-manifest';
import { GetIncomingPackets } from '../src/GetIncomingPackets';
import { GetOutgoingPackets } from '../src/GetOutgoingPackets';
import { IncomingHeader } from '../src/IncomingHeader';
import { OutgoingHeader } from '../src/OutgoingHeader';
import { PACKET_REVISION, SERVER_PUBLIC_KEY } from '../src/PacketManifest';

const TOKEN = 'build-token';

/** The stock manifest with every id but the two pinned ones moved, as a hotel that rotated serves it. */
const rotated = () => {
    const move = (ids: Record<string, number>, pinned: string) => Object.fromEntries(Object.entries(ids).map(([ name, id ], index) => [ name, (name === pinned) ? id : 10000 + index ]));

    return { revision: 'TURBO-0123456789abcdef', incoming: move(manifest.incoming, 'DisconnectReasonMessage'), outgoing: move(manifest.outgoing, 'ClientHelloComposer') };
};

/** A hotel's three build routes: the manifest for the right token, what it was told is finished, and the releases it was sent. */
const hotel = async (served: unknown) => {
    const finished: string[] = [];
    const releases: Buffer[] = [];
    const server = createServer((request, response) => {
        const chunks: Buffer[] = [];

        request.on('data', (chunk: Buffer) => chunks.push(chunk));
        request.on('end', () => {
            const body = Buffer.concat(chunks).toString();

            if (request.headers.authorization !== `Bearer ${TOKEN}`) {
                response.statusCode = 401;
                response.end('{"error":"That is not the build token."}');
            } else if ((request.method === 'GET') && (request.url === '/api/admin/client-build/manifest')) {
                response.end(JSON.stringify(served));
            } else if ((request.method === 'POST') && (request.url === '/api/admin/client-build/finished')) {
                finished.push((JSON.parse(body) as { revision: string }).revision);
                response.end('{"activating":true,"reloadNoticeSeconds":30}');
            } else if ((request.method === 'POST') && (request.url === '/api/admin/client-build/release')) {
                releases.push(Buffer.concat(chunks));
                response.end('{"message":"Release 4 waits to be deployed."}');
            } else {
                response.statusCode = 404;
                response.end();
            }
        });
    });

    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));

    return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/admin/client-build/manifest`, finished, releases, close: () => new Promise(resolve => server.close(resolve)) };
};

void test('the headers are the manifest\'s ids, and the hello\'s revision its revision', () => {
    assert.equal(IncomingHeader.AuthenticationOKMessage, manifest.incoming.AuthenticationOKMessage);
    assert.equal(OutgoingHeader.ClientHelloComposer, manifest.outgoing.ClientHelloComposer);
    assert.equal(PACKET_REVISION, manifest.revision);
});

void test('no two packets of a side share an id, so every registered class keeps its header', () => {
    for (const ids of [ manifest.incoming, manifest.outgoing ]) assert.equal(new Set(Object.values(ids)).size, Object.keys(ids).length);

    // A class registered under a name the manifest lacks would sit at the key "undefined".
    for (const registry of [ GetIncomingPackets(), GetOutgoingPackets() ]) assert.ok(Object.keys(registry).every(header => Number.isInteger(Number(header))));
});

void test('a hotel\'s rotated manifest is taken whole, less the packets this client does not have', () => {
    const served = rotated();
    const checked = checkPacketManifest({ ...served, incoming: { ...served.incoming, OnlyTheHotelHasMessage: 19000 } }, manifest);

    assert.deepEqual(checked, served);
});

void test('a manifest that cannot be built with is refused, with what is wrong', () => {
    const served = rotated();
    const { AuthenticationOKMessage: _dropped, ...incoming } = served.incoming;

    assert.throws(() => checkPacketManifest({ ...served, incoming }, manifest), /no id for 1 incoming packet\(s\) this client has: AuthenticationOKMessage/);
    assert.throws(() => checkPacketManifest({ ...served, incoming: { ...served.incoming, PingMessage: served.incoming.AuthenticationOKMessage } }, manifest), /the same incoming id/);
    assert.throws(() => checkPacketManifest({ ...served, outgoing: { ...served.outgoing, ClientHelloComposer: 4001 } }, manifest), /moves ClientHelloComposer/);
    assert.throws(() => checkPacketManifest({ ...served, incoming: { ...served.incoming, DisconnectReasonMessage: 12 } }, manifest), /moves DisconnectReasonMessage/);
    assert.throws(() => checkPacketManifest({ ...served, outgoing: { ...served.outgoing, PongComposer: 40000 } }, manifest), /not a header/);
    assert.throws(() => checkPacketManifest({ ...served, revision: '' }, manifest), /no revision/);
    assert.throws(() => checkPacketManifest('nothing', manifest), /no revision/);
});

void test('a hotel that encrypts has its public key compiled in, and the committed manifest has none', () => {
    const served = rotated();
    const encryption = { modulus: 'c0ffee', exponent: '10001' };

    assert.equal(SERVER_PUBLIC_KEY, undefined);
    assert.deepEqual(checkPacketManifest({ ...served, encryption: { ...encryption, more: 1 } }, manifest).encryption, encryption);

    // Turbo writes null while its encryption is off; an older one leaves it out.
    assert.deepEqual(checkPacketManifest({ ...served, encryption: null }, manifest), served);

    for (const malformed of [ 'c0ffee', {}, { modulus: 'c0ffee' }, { modulus: '', exponent: '3' }, { modulus: 'not hex', exponent: '3' }, { modulus: 'c0ffee', exponent: 3 } ]) {
        assert.throws(() => checkPacketManifest({ ...served, encryption: malformed }, manifest), /encryption key is not a modulus and an exponent in hex/);
    }
});

void test('a build reads the manifest with its token and tells the hotel the revision it built', async () => {
    const served = rotated();
    const { url, finished, close } = await hotel(served);

    try {
        const built = await fetchPacketManifest({ url, token: TOKEN }, manifest);

        assert.deepEqual(built, served);

        await reportBuildFinished({ url, token: TOKEN }, built.revision);

        assert.deepEqual(finished, [ served.revision ]);
    } finally {
        await close();
    }
});

void test('a build with the wrong token, or a hotel that is not there, fails instead of building with other ids', async () => {
    const { url, finished, close } = await hotel(rotated());

    try {
        await assert.rejects(fetchPacketManifest({ url, token: 'wrong' }, manifest), /answered 401 \(is TURBO_BUILD_TOKEN the hotel's build token\?\)/);
        await assert.rejects(reportBuildFinished({ url, token: 'wrong' }, 'TURBO-x'), /answered 401/);
        assert.deepEqual(finished, []);
    } finally {
        await close();
    }

    await assert.rejects(fetchPacketManifest({ url, token: TOKEN }, manifest), /the hotel did not answer/);
});

void test('the hotel is named by the environment, and never without its token', () => {
    assert.equal(packetManifestSource({}), undefined);
    assert.equal(packetManifestSource({ TURBO_MANIFEST_URL: '  ' }), undefined);
    assert.deepEqual(packetManifestSource({ TURBO_MANIFEST_URL: 'https://admin.example.com/api/admin/client-build/manifest', TURBO_BUILD_TOKEN: ' t ' }), { url: 'https://admin.example.com/api/admin/client-build/manifest', token: 't' });
    assert.throws(() => packetManifestSource({ TURBO_MANIFEST_URL: 'https://admin.example.com/api/admin/client-build/manifest' }), /without TURBO_BUILD_TOKEN/);
    assert.equal(finishedUrl('https://admin.example.com/api/admin/client-build/manifest'), 'https://admin.example.com/api/admin/client-build/finished');
    assert.equal(reportsWhenBuilt({}), true);
    assert.equal(reportsWhenBuilt({ TURBO_BUILD_REPORT: 'OFF' }), false);
});

void test('a release is sent as it is, with the token, and the hotel says what became of it', async () => {
    const { url, releases, close } = await hotel(undefined);
    const zip = Uint8Array.from([ 80, 75, 3, 4, 0, 255 ]);

    try {
        assert.equal(await sendRelease({ url, token: TOKEN }, zip), 'Release 4 waits to be deployed.');
        assert.deepEqual(releases.map(sent => [ ...sent ]), [ [ ...zip ] ]);
        await assert.rejects(sendRelease({ url, token: 'another' }, zip), /Could not send the client to the hotel: the hotel answered 401/);
    } finally {
        await close();
    }
});
