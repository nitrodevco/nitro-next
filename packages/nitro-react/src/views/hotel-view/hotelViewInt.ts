/** AS3 `int(String)`: the leading integer, 0 when there is none. */
export const hotelViewInt = (value: string | undefined) => parseInt(value ?? '', 10) | 0;
