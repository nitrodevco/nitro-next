/**
 * A signed 64-bit integer as the two signed ints a composer sends for it, high 32 bits first. The
 * counterpart of `ReadLong`. Exact for |value| < 2^53.
 *
 *   return [ ...WriteLong(this.params.transactionId) ];
 */
export const WriteLong = (value: number): [ number, number ] => {
    const high = Math.floor(value / 4294967296);
    const low = value - (high * 4294967296);

    return [ high | 0, low | 0 ];
};
