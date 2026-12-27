import { BinaryReader } from '@nitrodevco/nitro-api';

import { ArcFour } from './ArcFour';

const LENGTH_BYTES = 4;
const HEADER_BYTES = 2;

/**
 * What the socket has received and not read yet. Bytes are decrypted once, as they arrive, so a
 * packet split across messages leaves no key stream to rewind (`EvaWireFormat.splitMessages`
 * marks and resets its cipher instead).
 */
export class IncomingPacketBuffer {
    private _bytes = new Uint8Array(0);
    private _position = 0;
    private _cipher: ArcFour | undefined;

    public append(data: ArrayBuffer) {
        const unread = this._bytes.subarray(this._position);
        const bytes = new Uint8Array(unread.length + data.byteLength);

        bytes.set(unread);
        bytes.set(new Uint8Array(data), unread.length);

        this._cipher?.process(bytes.subarray(unread.length));

        this._bytes = bytes;
        this._position = 0;
    }

    /** Everything after the packet last read is encrypted, what has already arrived included. */
    public decryptWith(cipher: ArcFour) {
        this._cipher = cipher;

        cipher.process(this._bytes.subarray(this._position));
    }

    /** The next packet, from its header on, or `undefined` until all of it has arrived. */
    public next(): BinaryReader | undefined {
        const start = this._position + LENGTH_BYTES;

        if (start > this._bytes.length) return undefined;

        const length = new DataView(this._bytes.buffer).getInt32(this._position);

        if (length < HEADER_BYTES) throw new RangeError(`Malformed packet length: ${length}`);
        if (start + length > this._bytes.length) return undefined;

        this._position = start + length;

        return new BinaryReader(this._bytes.buffer.slice(start, this._position));
    }

    public clear() {
        this._bytes = new Uint8Array(0);
        this._position = 0;
        this._cipher = undefined;
    }
}
