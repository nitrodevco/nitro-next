/**
 * The `subtract` tint mode for theme skins, beside the client's multiply: each channel of a coloured
 * pixel becomes `colour - (255 - value)`, not under 0, alpha kept. White takes the colour, black
 * stays black and greys come out darker than with multiply. For art drawn for it, chosen per variant
 * (`tintMode`) or window. Not in Flash.
 */
export type ThemeTintMode = 'multiply' | 'subtract';

/** Anything else is multiply. */
export const isSubtractTint = (mode: unknown): mode is 'subtract' => mode === 'subtract';

/** In place; fully transparent pixels are left. */
export const subtractTintPixels = (pixels: Uint8ClampedArray, color: number): void => {
    const red = (color >> 16) & 0xff;
    const green = (color >> 8) & 0xff;
    const blue = color & 0xff;

    for (let i = 0; i < pixels.length; i += 4) {
        if (!pixels[i + 3]) continue;

        pixels[i] = red - (255 - pixels[i]);
        pixels[i + 1] = green - (255 - pixels[i + 1]);
        pixels[i + 2] = blue - (255 - pixels[i + 2]);
    }
};
