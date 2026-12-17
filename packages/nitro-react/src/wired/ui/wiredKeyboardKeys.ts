/**
 * The keys of wired's on-screen keyboard, by their key codes - build 140's `UnknownClass_7b52f2`, with the
 * keyboard layouts of `UnknownClass_4371cd`.
 */

/** The account's keyboard layout (`SessionDataManager.keyboardLayout`). */
export const WIRED_KEYBOARD_QWERTY = 0;
export const WIRED_KEYBOARD_AZERTY = 1;
export const WIRED_KEYBOARD_QWERTZ = 2;

export const WIRED_KEY_ENTER = 13;
export const WIRED_KEY_SPACE = 32;
export const WIRED_KEY_UP = 38;

/** T: moves the typing to the chat field, so no wired can have it. */
export const WIRED_KEY_CHAT = 84;

/** W, A, S and D, and the arrows they stand for - up, left, down and right. */
export const WIRED_KEYS_WASD: readonly number[] = [ 87, 65, 83, 68 ];
export const WIRED_KEYS_ARROWS: readonly number[] = [ 38, 37, 40, 39 ];

/** The rows the keys are picked from in the editor, and the order the keyboard lays them out in. */
export const WIRED_KEY_ROWS: readonly (readonly number[])[] = [
    [ 49, 50, 51, 52, 53, 54, 55, 56, 57, 48 ],
    [ 81, 87, 69, 82, 84, 89, 85, 73, 79, 80 ],
    [ 65, 83, 68, 70, 71, 72, 74, 75, 76, 13 ],
    [ 90, 88, 67, 86, 66, 78, 77, 38 ],
    [ 32, 37, 40, 39 ],
];

const NAMES: Readonly<Record<number, string>> = { 13: 'enter', 32: 'space', 37: 'left', 38: 'up', 39: 'right', 40: 'down' };
const LABELS: Readonly<Record<number, string>> = { 13: 'Enter', 32: 'Space', 37: '←', 38: '↑', 39: '→', 40: '↓' };

export const isWiredArrowKey = (code: number): boolean => WIRED_KEYS_ARROWS.includes(code);
export const isWiredWasdKey = (code: number): boolean => WIRED_KEYS_WASD.includes(code);
export const isWiredDigitKey = (code: number): boolean => (code >= 48) && (code <= 57);
export const isWiredLetterKey = (code: number): boolean => (code >= 65) && (code <= 90);

/** The input a key is for the room's triggers (`key_w`, `key_left`), or `null` for one no wired can have. */
export const wiredKeyInput = (code: number): string | null => {
    if (code === WIRED_KEY_CHAT) return null;

    if (isWiredLetterKey(code) || isWiredDigitKey(code)) return `key_${String.fromCharCode(code).toLowerCase()}`;

    return NAMES[code] ? `key_${NAMES[code]}` : null;
};

export const wiredKeyLabel = (code: number): string => LABELS[code] ?? String.fromCharCode(code);

/** The arrow W, A, S or D stands for; any other key is itself. */
export const wasdToWiredArrow = (code: number): number => WIRED_KEYS_ARROWS[WIRED_KEYS_WASD.indexOf(code)] ?? code;

/** The key that is where `code` is on a qwerty keyboard: an azerty one has Z and Q where W and A are. */
export const wiredKeyOnLayout = (code: number, keyboardLayout: number): number => {
    if (keyboardLayout !== WIRED_KEYBOARD_AZERTY) return code;

    switch (code) {
        case 87: return 90;
        case 90: return 87;
        case 65: return 81;
        case 81: return 65;
        default: return code;
    }
};

/** How many keys wide a key is. */
export const wiredKeyUnits = (code: number): number => {
    if (code === WIRED_KEY_SPACE) return 5;

    return (code === WIRED_KEY_ENTER) ? 2 : 1;
};
