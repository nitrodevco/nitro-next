/**
 * MD5 of a text's UTF-8 bytes as lower-case hex - what Flash gets from `com.hurlant.crypto.hash.MD5`
 * over a `ByteArray` filled with `writeUTFBytes`, read out with `Hex.fromArray`. The browser's
 * `crypto.subtle` has no MD5.
 */

/** Each round's left rotations, four per round. */
const SHIFTS = [ 7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21 ];

/** `floor(abs(sin(i + 1)) * 2^32)`. */
const CONSTANTS = Array.from({ length: 64 }, (unused, index) => Math.floor(Math.abs(Math.sin(index + 1)) * 0x100000000) >>> 0);

const rotateLeft = (value: number, count: number) => ((value << count) | (value >>> (32 - count))) >>> 0;

export const md5Hex = (text: string): string => {
    const bytes = new TextEncoder().encode(text);
    // The message, a 1 bit, zeros up to 56 bytes past a multiple of 64, and the bit length (little-endian).
    const paddedLength = (((bytes.length + 8) >>> 6) + 1) << 6;
    const padded = new Uint8Array(paddedLength);

    padded.set(bytes);
    padded[bytes.length] = 0x80;

    const view = new DataView(padded.buffer);
    const bitLength = bytes.length * 8;

    view.setUint32(paddedLength - 8, bitLength >>> 0, true);
    view.setUint32(paddedLength - 4, Math.floor(bitLength / 0x100000000), true);

    let a0 = 0x67452301;
    let b0 = 0xefcdab89;
    let c0 = 0x98badcfe;
    let d0 = 0x10325476;

    for (let offset = 0; offset < paddedLength; offset += 64) {
        const words = Array.from({ length: 16 }, (unused, index) => view.getUint32(offset + (index * 4), true));
        let a = a0;
        let b = b0;
        let c = c0;
        let d = d0;

        for (let i = 0; i < 64; i++) {
            const round = i >>> 4;
            let f: number;
            let g: number;

            if (round === 0) {
                f = (b & c) | (~b & d);
                g = i;
            } else if (round === 1) {
                f = (d & b) | (~d & c);
                g = ((5 * i) + 1) % 16;
            } else if (round === 2) {
                f = b ^ c ^ d;
                g = ((3 * i) + 5) % 16;
            } else {
                f = c ^ (b | ~d);
                g = (7 * i) % 16;
            }

            const next = d;

            d = c;
            c = b;
            b = (b + rotateLeft((a + f + CONSTANTS[i] + words[g]) >>> 0, SHIFTS[(round * 4) + (i % 4)])) >>> 0;
            a = next;
        }

        a0 = (a0 + a) >>> 0;
        b0 = (b0 + b) >>> 0;
        c0 = (c0 + c) >>> 0;
        d0 = (d0 + d) >>> 0;
    }

    const digest = new DataView(new ArrayBuffer(16));

    [ a0, b0, c0, d0 ].forEach((word, index) => digest.setUint32(index * 4, word, true));

    return Array.from(new Uint8Array(digest.buffer), byte => byte.toString(16).padStart(2, '0')).join('');
};
