/**
 * The client's half of the key exchange (`IncomingMessages`, `RSAKey`, `DiffieHellman`): a
 * Diffie-Hellman exchange whose values the server signs with its RSA key and the client encrypts to
 * it, as decimal text in PKCS#1 v1.5 blocks written in hex.
 *
 * The RSA is done here because WebCrypto has neither PKCS#1 v1.5 encryption nor a way to read back
 * what was signed.
 */

/** PKCS#1 v1.5 block types: what a private key signed, and what is encrypted to a public key. */
const SIGNED_BLOCK = 1;
const ENCRYPTED_BLOCK = 2;
/** The least a block spends on its type, its separators and 8 bytes of padding. */
const PADDING_BYTES = 11;
const PRIVATE_KEY_BYTES = 30;

const toHex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');

const fromHex = (hex: string) => {
    const padded = (hex.length % 2) ? `0${hex}` : hex;

    return Uint8Array.from({ length: padded.length / 2 }, (_, index) => parseInt(padded.substring(index * 2, (index * 2) + 2), 16));
};

const hexToBigInt = (hex: string) => {
    if (!/^[0-9a-f]+$/i.test(hex)) throw new Error('Not a hexadecimal number');

    return BigInt(`0x${hex}`);
};

const modPow = (base: bigint, exponent: bigint, modulus: bigint) => {
    let result = 1n;
    let square = base % modulus;

    for (let bits = exponent; bits > 0n; bits >>= 1n) {
        if (bits & 1n) result = (result * square) % modulus;

        square = (square * square) % modulus;
    }

    return result;
};

/** Random bytes with no zero among them: a zero ends the padding. */
const randomPadding = (length: number) => {
    const bytes = crypto.getRandomValues(new Uint8Array(length));

    while (bytes.includes(0)) {
        const spare = crypto.getRandomValues(new Uint8Array(length));

        for (let index = 0; index < length; index++) bytes[index] ||= spare[index];
    }

    return bytes;
};

export class KeyExchange {
    private readonly _modulus: bigint;
    private readonly _exponent: bigint;
    private readonly _blockHexLength: number;
    private _prime = 0n;
    private _privateKey = 0n;

    /** The hotel's RSA public key, both numbers in hex. */
    constructor(modulus: string, exponent: string) {
        this._modulus = hexToBigInt(modulus);
        this._exponent = hexToBigInt(exponent);
        this._blockHexLength = Math.ceil(this._modulus.toString(16).length / 2) * 2;
    }

    /** Takes the server's prime and generator and returns our public key, encrypted for it. */
    public start(signedPrime: string, signedGenerator: string) {
        const prime = this.readSigned(signedPrime);
        const generator = this.readSigned(signedGenerator);

        if (prime <= 2n || generator >= prime) throw new Error('Invalid DH prime and generator');

        this._prime = prime;
        this._privateKey = hexToBigInt(toHex(crypto.getRandomValues(new Uint8Array(PRIVATE_KEY_BYTES))));

        return this.encrypt(modPow(generator, this._privateKey, prime));
    }

    /** Takes the server's public key and returns the key both sides now share. */
    public finish(signedPublicKey: string) {
        if (!this._prime) throw new Error('The key exchange was not started');

        const publicKey = this.readSigned(signedPublicKey);

        if (publicKey < 2n) throw new Error('Invalid DH public key');

        return fromHex(modPow(publicKey, this._privateKey, this._prime).toString(16));
    }

    /** Throws unless the server's private key signed it. */
    private readSigned(hex: string) {
        if (!hex.length || (hex.length % this._blockHexLength)) throw new Error('Signed value has the wrong length');

        let text = '';

        for (let at = 0; at < hex.length; at += this._blockHexLength) {
            const signed = hexToBigInt(hex.substring(at, at + this._blockHexLength));
            const block = fromHex(modPow(signed, this._exponent, this._modulus).toString(16).padStart(this._blockHexLength, '0'));
            const separator = block.indexOf(0, 2);

            if (block[0] !== 0 || block[1] !== SIGNED_BLOCK || separator < (PADDING_BYTES - 1) || block.subarray(2, separator).some(byte => byte !== 0xFF)) {
                throw new Error('Value was not signed with the key this client was built with');
            }

            text += new TextDecoder().decode(block.subarray(separator + 1));
        }

        if (!/^\d+$/.test(text)) throw new Error('Signed value is not a number');

        return BigInt(text);
    }

    private encrypt(value: bigint) {
        const text = new TextEncoder().encode(value.toString());
        const blockLength = this._blockHexLength / 2;
        const chunkLength = blockLength - PADDING_BYTES;

        let hex = '';

        for (let at = 0; at < text.length; at += chunkLength) {
            const chunk = text.subarray(at, at + chunkLength);
            const padding = randomPadding(blockLength - chunk.length - 3);
            const block = Uint8Array.of(0, ENCRYPTED_BLOCK, ...padding, 0, ...chunk);

            hex += modPow(hexToBigInt(toHex(block)), this._exponent, this._modulus).toString(16).padStart(this._blockHexLength, '0');
        }

        return hex;
    }
}
