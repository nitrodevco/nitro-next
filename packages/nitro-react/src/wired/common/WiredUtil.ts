/**
 * The wired package's helpers that work on data (`Util.as`), and the small numeric rules the package
 * repeats: AS3's `int(x)` and the slider's clamp.
 *
 * The rest of `Util.as` manipulates Flash windows and has no counterpart in a declarative tree. Its
 * `disableSection` rule (half blend and no input, unless tagged `DO_NOT_DISABLE`) is what the wired
 * kit's `disabled` props implement.
 */
import { ColorConverter } from '@nitrodevco/nitro-api';
import { IWiredVariable, VariableType } from '@nitrodevco/nitro-packets';

import { clamp } from '#base/utils/clamp';

export const VARIABLE_SYNTAX_MODE_PRETTIFY = 0;
export const VARIABLE_SYNTAX_MODE_NONE = 1;

/** A disabled window is composited at half its own blend. */
export const WIRED_DISABLED_BLEND = 0.5;

const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

/** ActionScript's `int(x)`: `ToInt32`, with `NaN` becoming 0. */
export const toInt = (value: number): number => (value | 0);

/**
 * Raised to `min`, then lowered to `max`, so `max` wins should the range be empty. A slider takes
 * any value and holds it clamped, so a box saved with a value outside it reads back as the nearest
 * end.
 */
export const clampSliderValue = (value: number, min: number, max: number): number => clamp(value, min, max);

/**
 * ActionScript's `Number(string)`: an empty or blank string is 0, anything unparsable is `NaN`.
 * JavaScript's `Number` has the same rules, including `0x` literals, so this only names it.
 */
const toNumber = (text: string): number => Number(text);

/** Only the first `@` and `~` go; every dot becomes an underscore. */
export const flatVariableName = (variable: IWiredVariable): string =>
    variable.variableName.replace('@', '').replace('~', '').replace(/\./g, '_');

export const splitVariableName = (variable: IWiredVariable): string[] => variable.variableName.split('.');

/**
 * A packed variable shown as its parts: the internal `@position` (`x << 8 | y`),
 * `@projectile.animation.position` (the same with signed bytes) and `@occupation` (`x << 16 | y << 8
 * | r`), and the smart `~recolorable_furni.color.rgb` / `.hsl`. Only for a variable with a text
 * connector, as in Flash.
 */
export const getPackedVariableText = (variable: IWiredVariable, value: number): string | null => {
    if (!variable.textConnector) return null;

    if ((Number(variable.variableType) === Number(VariableType.INTERNAL)) && (value >= 0)) {
        if ((variable.variableName === '@position') && (value <= 65535)) return `x: ${value >> 8}, y: ${value & 0xFF}`;

        if ((variable.variableName === '@projectile.animation.position') && (value <= 65535)) return `x: ${(value << 16) >> 24}, y: ${(value << 24) >> 24}`;

        if ((variable.variableName === '@occupation') && (value <= 16777215)) return `x: ${value >> 16}, y: ${(value >> 8) & 0xFF}, r: ${value & 0xFF}`;
    } else if ((Number(variable.variableType) === Number(VariableType.UNKNOWN_3)) && (value >= 0) && (value <= 16777215)) {
        if (variable.variableName === '~recolorable_furni.color.rgb') return `#${value.toString(16).toUpperCase().padStart(6, '0')}`;

        if (variable.variableName === '~recolorable_furni.color.hsl') return `hsl(${value >> 16},${(value >> 8) & 0xFF},${value & 0xFF})`;
    }

    return null;
};

/**
 * The text a variable connects to a value, if it has a text connector: a packed variable's parts,
 * the value's own label, else the connector's fallback (`_=` line).
 */
export const getConnectedText = (variable: IWiredVariable, value: number): string | null => {
    if (!variable.textConnector) return null;

    return getPackedVariableText(variable, value) ?? variable.textConnector.get(value) ?? variable.textConnectorFallback ?? null;
};

/**
 * `null` for a variable without a value, `Hidden` for the two sentinel ints, otherwise the value
 * with its connected text in parentheses.
 */
export const variableValueWithString = (variable: IWiredVariable, value: number): string | null => {
    if (!variable.hasValue) return null;

    if ((value === INT_MAX) || (value === INT_MIN)) return 'Hidden';

    const connected = getConnectedText(variable, value);

    return String(value) + ((connected === null) ? '' : ` (${connected})`);
};

/**
 * `0b` / `0x` prefixes only when `allowRadixPrefixes`, the fallback for anything that is not a
 * number, and `int()` truncation (so `'1.9'` is 1 and `''` is 0).
 */
export const getIntFromString = (text: string, fallback: number, allowRadixPrefixes = false): number => {
    if (allowRadixPrefixes && (text.indexOf('0b') === 0)) return toInt(parseInt(text.substring(2), 2));

    if (allowRadixPrefixes && (text.indexOf('0x') === 0)) return toInt(parseInt(text.substring(2), 16));

    const value = toNumber(text);

    if (Number.isNaN(value)) return fallback;

    return toInt(value);
};

/** A 32-bit value sign-extended into the two ints of a long, high word first. */
export const pushIntAsLong = (params: number[], value: number): void => {
    params.push((value < 0) ? -1 : 0);
    params.push(value);
};

/** The two ints `pushIntAsLong` makes, for a form that builds its array as a literal. */
export const intAsLong = (value: number): [ number, number ] => [ (value < 0) ? -1 : 0, value ];

/** Internal variables last, newest id first; the rest by name. */
export const compareVariables = (a: IWiredVariable, b: IWiredVariable): number => {
    const aInternal = Number(a.variableType) === Number(VariableType.INTERNAL);
    const bInternal = Number(b.variableType) === Number(VariableType.INTERNAL);

    if (aInternal && !bInternal) return 1;

    if (bInternal && !aInternal) return -1;

    if (aInternal) {
        const aId = Number(a.variableId);
        const bId = Number(b.variableId);

        if (aId > bId) return -1;

        if (aId === bId) return 0;

        return 1;
    }

    return a.variableName.localeCompare(b.variableName);
};

/** Returns a sorted copy, as stores hold immutable arrays. */
export const sortVariables = <T extends IWiredVariable>(variables: readonly T[]): T[] => [ ...variables ].sort(compareVariables);

export const compareIntArrays = (a: readonly number[], b: readonly number[]): boolean => {
    if (a.length !== b.length) return false;

    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) return false;
    }

    return true;
};

export const findVariableById = <T extends IWiredVariable>(variables: readonly T[], variableId: string): T | null =>
    variables.find(variable => variable.variableId === variableId) ?? null;

/** `#rrggbb`, zero padded (an alpha byte, if any, is kept, as in Flash). */
export const uintToHexColor = (color: number): string => `#${(color >>> 0).toString(16).padStart(6, '0')}`;

/** `SOME_NAME` to `Some Name`. */
export const snakeToTitle = (text: string): string => {
    if (!text) return '';

    return text.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
};

/** Scales the HSL lightness byte, capped at 255. */
export const lightenColor = (color: number, factor: number): number => {
    const hsl = ColorConverter.rgbToHSL(color) >>> 0;
    const lightness = Math.min(255, Math.trunc((hsl & 0xFF) * factor));

    return ColorConverter.hslToRGB(((hsl & 0xFFFFFF00) | lightness) >>> 0);
};
