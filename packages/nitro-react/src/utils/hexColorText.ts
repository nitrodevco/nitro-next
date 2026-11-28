/**
 * The hex colour inputs build 116 adds to the room dimmer and the background toner
 * (`DimmerView`, `BackgroundColorFurniWidget`): six hex digits, with or without the `#`, read as an
 * RGB colour, and a colour written the way those windows show it.
 */
const HEX_COLOR = /^#?([0-9a-f]{6})$/i;

/** The colour a hex input's text names; `undefined` while it names none. */
export const parseHexColorText = (text: string): number | undefined => {
    const match = HEX_COLOR.exec(text.trim());

    return match ? Number.parseInt(match[1], 16) : undefined;
};

/** `#RRGGBB`, upper case. */
export const formatHexColorText = (color: number): string => `#${color.toString(16).toUpperCase().padStart(6, '0')}`;

/** The inputs' `maxChars`. */
export const HEX_COLOR_TEXT_MAX_CHARS = 7;
