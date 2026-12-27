/** The key exchange and ciphers against Node's own crypto, standing in for the server, and published RC4 vectors. */
import assert from 'node:assert/strict';
import { constants, createHash, DiffieHellmanGroup, generateKeyPairSync, getDiffieHellman, KeyObject, privateDecrypt, privateEncrypt } from 'node:crypto';
import { test } from 'node:test';

import { ArcFour } from '../../src/context/communication/ArcFour';
import { IncomingPacketBuffer } from '../../src/context/communication/IncomingPacketBuffer';
import { KeyExchange } from '../../src/context/communication/KeyExchange';

const BLOCK = 128;

const createRsa = (publicExponent: number) => {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: BLOCK * 8, publicExponent });
    const jwk = publicKey.export({ format: 'jwk' });
    const hex = (value: string) => Buffer.from(value, 'base64url').toString('hex');

    return { privateKey, modulus: hex(jwk.n!), exponent: hex(jwk.e!) };
};

const rsa = createRsa(3);

const inBlocks = (bytes: Buffer, size: number, map: (block: Buffer) => Buffer) => {
    const blocks: Buffer[] = [];

    for (let at = 0; at < bytes.length; at += size) blocks.push(map(bytes.subarray(at, at + size)));

    return Buffer.concat(blocks);
};

/** Decimal text in PKCS#1 v1.5 blocks, as the server signs its values. */
const sign = (value: bigint, key: KeyObject = rsa.privateKey) => inBlocks(Buffer.from(value.toString()), BLOCK - 11, block => privateEncrypt({ key, padding: constants.RSA_PKCS1_PADDING }, block)).toString('hex');

const decrypt = (hex: string, key: KeyObject) => BigInt(inBlocks(Buffer.from(hex, 'hex'), BLOCK, block => privateDecrypt({ key, padding: constants.RSA_PKCS1_PADDING }, block)).toString());

const toBigInt = (bytes: Buffer) => BigInt(`0x${bytes.toString('hex')}`);
const toBytes = (value: bigint) => {
    const hex = value.toString(16);

    return Buffer.from((hex.length % 2) ? `0${hex}` : hex, 'hex');
};

const createServer = () => {
    const server: DiffieHellmanGroup = getDiffieHellman('modp1');

    server.generateKeys();

    return server;
};

const packet = (header: number, ...body: number[]) => {
    const bytes = new Uint8Array(6 + body.length);
    const view = new DataView(bytes.buffer);

    view.setInt32(0, body.length + 2);
    view.setInt16(4, header);
    bytes.set(body, 6);

    return bytes;
};

const encrypted = (cipher: ArcFour, bytes: Uint8Array) => {
    const copy = Uint8Array.from(bytes);

    cipher.process(copy);

    return copy;
};

const join = (...parts: Uint8Array[]) => Uint8Array.from(parts.flatMap(part => [ ...part ])).buffer;

/** Each whole packet waiting, as its header and body. */
const readAll = (buffer: IncomingPacketBuffer) => {
    const packets: number[][] = [];

    for (let reader = buffer.next(); reader; reader = buffer.next()) {
        const header = reader.readShort();
        const body: number[] = [];

        while (reader.remaining()) body.push(reader.readByte());

        packets.push([ header, ...body ]);
    }

    return packets;
};

void test('RC4 gives the published ciphertexts', () => {
    const cases = [
        [ 'Key', 'Plaintext', 'bbf316e8d940af0ad3' ],
        [ 'Wiki', 'pedia', '1021bf0420' ],
        [ 'Secret', 'Attack at dawn', '45a01f645fc35b383552544b9bf5' ],
    ];

    for (const [ key, text, expected ] of cases) {
        const bytes = encrypted(new ArcFour(Buffer.from(key)), Buffer.from(text));

        assert.equal(Buffer.from(bytes).toString('hex'), expected);
    }
});

void test('RC4 carries its key stream on from one packet to the next', () => {
    const whole = encrypted(new ArcFour(Buffer.from('Secret')), Buffer.from('Attack at dawn'));
    const cipher = new ArcFour(Buffer.from('Secret'));
    const parts = [ 'Attack', ' at ', 'dawn' ].flatMap(part => [ ...encrypted(cipher, Buffer.from(part)) ]);

    assert.deepEqual(parts, [ ...whole ]);
});

void test('the client and the server end up with the same key', () => {
    for (const { privateKey, modulus, exponent } of [ rsa, createRsa(0x10001) ]) {
        const server = createServer();
        const client = new KeyExchange(modulus, exponent);

        // Past one RSA block each, so the values are signed and encrypted in several.
        const answer = client.start(sign(toBigInt(server.getPrime()), privateKey), sign(toBigInt(server.getGenerator()), privateKey));
        const clientKey = client.finish(sign(toBigInt(server.getPublicKey()), privateKey));
        const serverKey = toBytes(toBigInt(server.computeSecret(toBytes(decrypt(answer, privateKey)))));

        assert.equal(createHash('sha256').update(clientKey).digest('hex'), createHash('sha256').update(serverKey).digest('hex'));
    }
});

void test('a value another key signed is refused', () => {
    const server = createServer();
    const other = createRsa(3).privateKey;
    const [ prime, generator ] = [ toBigInt(server.getPrime()), toBigInt(server.getGenerator()) ];
    const client = new KeyExchange(rsa.modulus, rsa.exponent);

    assert.throws(() => client.start(sign(prime, other), sign(generator, other)));
    assert.throws(() => client.start('', ''));
    assert.throws(() => client.finish(sign(5n)), /not started/);

    client.start(sign(prime), sign(generator));

    assert.throws(() => client.finish(sign(toBigInt(server.getPublicKey()), other)));
});

void test('unusable Diffie-Hellman values are refused', () => {
    const client = new KeyExchange(rsa.modulus, rsa.exponent);

    for (const [ prime, generator ] of [ [ 2n, 1n ], [ 23n, 23n ], [ 23n, 29n ] ]) {
        assert.throws(() => client.start(sign(prime), sign(generator)), /Invalid DH prime/);
    }

    client.start(sign(23n), sign(5n));

    assert.throws(() => client.finish(sign(1n)), /Invalid DH public key/);
});

void test('a public key that is not hex is refused', () => {
    assert.throws(() => new KeyExchange('not a key', '3'));
    assert.throws(() => new KeyExchange(rsa.modulus, ''));
});

void test('packets are read whole, however the socket splits or joins them', () => {
    const bytes = new Uint8Array(join(packet(1, 7), packet(2), packet(3, 8, 9)));

    for (let size = 1; size <= bytes.length; size++) {
        const buffer = new IncomingPacketBuffer();
        const read: number[][] = [];

        for (let at = 0; at < bytes.length; at += size) {
            buffer.append(bytes.slice(at, at + size).buffer);
            read.push(...readAll(buffer));
        }

        assert.deepEqual(read, [ [ 1, 7 ], [ 2 ], [ 3, 8, 9 ] ], `in messages of ${size}`);
    }
});

void test('decryption starts behind the packet that turned it on, in the same message too', () => {
    const key = Buffer.from('shared');
    const server = new ArcFour(key);
    const buffer = new IncomingPacketBuffer();
    const last = encrypted(server, packet(11, 1, 2, 3));
    const after = encrypted(server, packet(12, 4));

    buffer.append(join(packet(10), last.subarray(0, 5)));

    assert.equal(buffer.next()?.readShort(), 10);

    buffer.decryptWith(new ArcFour(key));

    assert.deepEqual(readAll(buffer), []);

    buffer.append(join(last.subarray(5), after));

    assert.deepEqual(readAll(buffer), [ [ 11, 1, 2, 3 ], [ 12, 4 ] ]);
});

void test('a length no packet can have is an error', () => {
    const buffer = new IncomingPacketBuffer();

    buffer.append(Uint8Array.of(0, 0, 0, 1, 0).buffer);

    assert.throws(() => buffer.next(), /Malformed packet length: 1/);
});
