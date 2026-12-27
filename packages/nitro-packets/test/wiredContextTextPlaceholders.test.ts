import assert from 'node:assert/strict';
import { test } from 'node:test';

import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { WiredContextParser, WiredFurniActionEventMessage } from '../src';

// `WiredContext` section 7 (`TextPlaceholders`: placeholder names, then capturer names) arrives with
// every Show Message and Bot Talk editor. A parser that skips an unknown section without reading it
// misreads everything after the context, starting with defaultIntParams.

/** A big-endian reader over the packet body, as `EvaWireDataWrapper` reads it. */
const wrap = (bytes: Buffer) => {
    let offset = 0;

    return {
        readInt: () => {
            const value = bytes.readInt32BE(offset);

            offset += 4;

            return value;
        },
        readShort: () => {
            const value = bytes.readInt16BE(offset);

            offset += 2;

            return value;
        },
        readBoolean: () => bytes[offset++] !== 0,
        readString: () => {
            const length = bytes.readUInt16BE(offset);
            const value = bytes.toString('utf8', offset + 2, offset + 2 + length);

            offset += 2 + length;

            return value;
        },
        get bytesAvailable() {
            return offset < bytes.length;
        },
        get remaining() {
            return bytes.length - offset;
        },
    } as unknown as IMessageDataWrapper & { remaining: number };
};

// Official client capture, WiredFurniAction for a Show Message box (132 bytes).
const OFFICIAL_SHOW_MESSAGE = '00000014000000000000000000000E617FFF000100000000000300000000000000CAFFFFFFFF0000000000000000000000010000000000000007000000000100000000000000010000000300000000000000C8000000C900000000000000010000000000000000010000000700000000000000000000000300000000000000CAFFFFFFFF';

void test('official Show Message editor: section 7 is read and defaultIntParams follow it', () => {
    const wrapper = wrap(Buffer.from(OFFICIAL_SHOW_MESSAGE, 'hex'));
    const { def } = new WiredFurniActionEventMessage().parse(wrapper);

    assert.equal(def.code, 7);
    assert.deepEqual(def.intParams, [ 0, 202, -1 ]);
    assert.deepEqual(def.wiredContext.textPlaceholders, { placeholderNames: [], capturerNames: [] });
    assert.deepEqual(def.defaultIntParams, [ 0, 202, -1 ]);
    assert.equal(wrapper.remaining, 0);
});

void test('section 7 names are read in order, placeholders then capturers', () => {
    const string = (value) => {
        const body = Buffer.from(value, 'utf8');
        const length = Buffer.alloc(2);

        length.writeUInt16BE(body.length);

        return Buffer.concat([ length, body ]);
    };
    const int = (value) => {
        const buffer = Buffer.alloc(4);

        buffer.writeInt32BE(value);

        return buffer;
    };
    const wrapper = wrap(Buffer.concat([ int(1), int(7), int(2), string('trigger_text'), string('name'), int(1), string('score') ]));

    assert.deepEqual(WiredContextParser(wrapper).textPlaceholders, { placeholderNames: [ 'trigger_text', 'name' ], capturerNames: [ 'score' ] });
    assert.equal(wrapper.remaining, 0);
});
