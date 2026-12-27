/**
 * Flash colour numbers and the theme's `#rrggbb` colour strings, each way.
 */

/** As `#rrggbb` from the low 24 bits, so an `0xAARRGGBB` value loses its alpha byte. */
export const toCssHexColor = (color: number): string => `#${(color & 0xFFFFFF).toString(16).padStart(6, '0')}`;

/**
 * Reads `#rgb`, `#rrggbb` or `#aarrggbb` / `0xaarrggbb`. `NaN` when none, so each caller picks its
 * fallback.
 */
export const parseCssHexColor = (color: string): number => {
    let hex = color.trim().replace(/^#|^0x/i, '');

    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');

    return Number.parseInt(hex, 16);
};
