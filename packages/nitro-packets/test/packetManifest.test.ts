import assert from 'node:assert/strict';
import { test } from 'node:test';

import manifest from '../packet-manifest.json';
import { GetIncomingPackets } from '../src/GetIncomingPackets';
import { GetOutgoingPackets } from '../src/GetOutgoingPackets';
import { IncomingHeader } from '../src/IncomingHeader';
import { OutgoingHeader } from '../src/OutgoingHeader';
import { PACKET_REVISION, SERVER_PUBLIC_KEY } from '../src/PacketManifest';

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

void test('the committed manifest has no hotel\'s key, so a client of it does not encrypt', () => {
    assert.equal(SERVER_PUBLIC_KEY, undefined);
});
