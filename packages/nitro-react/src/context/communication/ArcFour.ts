/** RC4 (`ArcFour`). One instance is one direction's key stream, which moves on with every byte. */
export class ArcFour {
    private readonly _box = new Uint8Array(256);
    private _i = 0;
    private _j = 0;

    constructor(key: Uint8Array) {
        for (let index = 0; index < 256; index++) this._box[index] = index;

        let swap = 0;

        for (let index = 0; index < 256; index++) {
            swap = (swap + this._box[index] + key[index % key.length]) & 0xFF;

            this.swap(index, swap);
        }
    }

    /** Encrypts or decrypts the bytes where they lie: the two are the same operation. */
    public process(bytes: Uint8Array) {
        for (let index = 0; index < bytes.length; index++) {
            this._i = (this._i + 1) & 0xFF;
            this._j = (this._j + this._box[this._i]) & 0xFF;

            this.swap(this._i, this._j);

            bytes[index] ^= this._box[(this._box[this._i] + this._box[this._j]) & 0xFF];
        }
    }

    private swap(a: number, b: number) {
        const value = this._box[a];

        this._box[a] = this._box[b];
        this._box[b] = value;
    }
}
