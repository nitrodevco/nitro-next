/**
 * The hex colour inputs of the room dimmer and background toner: six hex digits, with or without
 * `#`. From Habbo's JavaScript client.
 */
const HEX_COLOR = /^#?([0-9a-f]{6})$/i;

/** `undefined` while the text names no colour. */
export const parseHexColorText = (text: string): number | undefined => {
    const match = HEX_COLOR.exec(text.trim());

    return match ? Number.parseInt(match[1], 16) : undefined;
};

/** `#RRGGBB`, upper case. */
export const formatHexColorText = (color: number): string => `#${color.toString(16).toUpperCase().padStart(6, '0')}`;

export const HEX_COLOR_TEXT_MAX_CHARS = 7;
