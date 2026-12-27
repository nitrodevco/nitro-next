/** A clock or date field as two digits: a `0` before a value under 10. */
export const twoDigits = (value: number): string => ((value < 10) ? `0${value}` : String(value));
