/**
 * Which keys wired's on-screen keyboard shows, where each goes and what a key of the user's own keyboard
 * is on it - build 140's `UnknownClass_3ae1e1` (`show`, `hasKey` and `layout`).
 */
import type { IWiredUi } from '@nitrodevco/nitro-packets';

import { isWiredDigitKey, isWiredLetterKey, isWiredWasdKey, wasdToWiredArrow, WIRED_KEY_ENTER, WIRED_KEY_ROWS, WIRED_KEY_SPACE, WIRED_KEYS_ARROWS, WIRED_KEYS_WASD, wiredKeyInput, wiredKeyOnLayout, wiredKeyUnits } from './wiredKeyboardKeys';

const KEY_WIDTH = 34;
const KEY_HEIGHT = 30;
const KEY_GAP = 4;
const GROUP_GAP = 5;
const MAX_KEYS_PER_ROW = 6;
/** Between the W, A, S, D group and the arrows. */
const DIRECTIONS_GAP = 16;
const SIDE_MARGIN = 10;
const MIN_WIDTH = 200;
const MAX_SPACE_WIDTH = 160;
const BOTTOM_MARGIN = 6;

type Keyboard = Pick<IWiredUi, 'keys' | 'bindWasdToArrows'>;

export interface WiredKeyPlace {
    code: number;
    x: number;
    y: number;
    width: number;
    height: number;
    /** A direction shown to complete its group is there but does nothing. */
    enabled: boolean;
}

/** The key a press on `code` counts as: with the binding, W is the up arrow. */
export const boundWiredKey = (ui: Pick<IWiredUi, 'bindWasdToArrows'>, code: number): number => (ui.bindWasdToArrows ? wasdToWiredArrow(code) : code);

/** `hasKey`: whether the keyboard answers to this key. */
export const hasWiredKey = (ui: Keyboard, code: number): boolean => (wiredKeyInput(code) !== null) && ui.keys.includes(boundWiredKey(ui, code));

/** The key its letter names: where the user's own keyboard has it, which only matters while W, A, S, D are the arrows. */
export const wiredKeyOnKeyboard = (ui: Pick<IWiredUi, 'bindWasdToArrows'>, code: number, keyboardLayout: number): number => (ui.bindWasdToArrows ? wiredKeyOnLayout(code, keyboardLayout) : code);

/**
 * The keyboard's content laid out: digits, letters, then the directions with W, A, S, D beside the arrows
 * when they are bound, and Space and Enter last.
 */
export const layoutWiredKeyboard = (ui: Keyboard): { keys: WiredKeyPlace[]; width: number; height: number } => {
    const keys: WiredKeyPlace[] = [];
    const hasSpace = hasWiredKey(ui, WIRED_KEY_SPACE);
    const hasEnter = hasWiredKey(ui, WIRED_KEY_ENTER);
    const hasArrows = WIRED_KEYS_ARROWS.some(code => hasWiredKey(ui, code));
    const hasWasdGroup = ui.bindWasdToArrows && hasArrows;
    const all = WIRED_KEY_ROWS.flat().filter(code => hasWiredKey(ui, code) && !(hasWasdGroup && isWiredWasdKey(code)));
    const digits = all.filter(isWiredDigitKey);
    const letters = all.filter(isWiredLetterKey);

    const step = KEY_WIDTH + KEY_GAP;
    const groupWidth = (3 * KEY_WIDTH) + (2 * KEY_GAP);
    const directionsWidth = hasWasdGroup ? ((2 * groupWidth) + DIRECTIONS_GAP) : groupWidth;
    const columns = Math.min(MAX_KEYS_PER_ROW, Math.max(digits.length, letters.length));
    const width = Math.max(MIN_WIDTH, directionsWidth + (2 * SIDE_MARGIN), (columns * step) - KEY_GAP + (2 * SIDE_MARGIN));
    let y = SIDE_MARGIN;

    const place = (code: number, x: number, at: number, keyWidth: number) => {
        keys.push({ code, x, y: at, width: keyWidth, height: KEY_HEIGHT, enabled: hasWiredKey(ui, code) });
    };

    const placeRows = (codes: readonly number[]) => {
        const perRow = Math.max(1, Math.min(MAX_KEYS_PER_ROW, Math.floor((width - (2 * SIDE_MARGIN) + KEY_GAP) / step)));

        for (let start = 0; start < codes.length; start += perRow) {
            const row = codes.slice(start, start + perRow);
            const left = Math.floor((width - (row.length * step) + KEY_GAP) / 2);

            row.forEach((code, index) => place(code, left + (index * step), y, KEY_WIDTH));
            y += KEY_HEIGHT + KEY_GAP;
        }
    };

    /** Up on top, the other three under it. */
    const placeDirections = (codes: readonly number[], left: number) => {
        codes.forEach((code, index) => place(code, left + (((index === 0) ? 1 : (index - 1)) * step), y + ((index === 0) ? 0 : (KEY_HEIGHT + KEY_GAP)), KEY_WIDTH));
    };

    placeRows(digits);

    if (digits.length && letters.length) y += GROUP_GAP;

    placeRows(letters);

    if (hasArrows) {
        if (digits.length || letters.length) y += GROUP_GAP;

        const left = Math.floor((width - directionsWidth) / 2);

        if (hasWasdGroup) placeDirections(WIRED_KEYS_WASD, left);

        placeDirections(WIRED_KEYS_ARROWS, hasWasdGroup ? (left + groupWidth + DIRECTIONS_GAP) : left);
        y += 2 * (KEY_HEIGHT + KEY_GAP);
    }

    if (hasSpace || hasEnter) {
        if (digits.length || letters.length || hasArrows) y += GROUP_GAP;

        const enterWidth = hasEnter ? (KEY_WIDTH * wiredKeyUnits(WIRED_KEY_ENTER)) : 0;
        const gap = (hasSpace && hasEnter) ? KEY_GAP : 0;
        const spaceWidth = hasSpace ? Math.min(MAX_SPACE_WIDTH, width - (2 * SIDE_MARGIN) - enterWidth - gap) : 0;
        const left = Math.floor((width - spaceWidth - gap - enterWidth) / 2);

        if (hasSpace) place(WIRED_KEY_SPACE, left, y, spaceWidth);

        if (hasEnter) place(WIRED_KEY_ENTER, left + spaceWidth + gap, y, enterWidth);

        y += KEY_HEIGHT + KEY_GAP;
    }

    return { keys, width, height: y + BOTTOM_MARGIN };
};

/**
 * `unk_6ffe94`: the key on screen a press of the user's own keyboard is, or `undefined`. The numeric
 * keypad's digits are the digits.
 */
export const wiredKeyForPress = (ui: Pick<IWiredUi, 'bindWasdToArrows'>, shown: readonly number[], keyCode: number, keyboardLayout: number): number | undefined => {
    const pressed = ((keyCode >= 96) && (keyCode <= 105)) ? (keyCode - 48) : keyCode;

    return shown.find(code => wiredKeyOnKeyboard(ui, code, keyboardLayout) === pressed);
};
