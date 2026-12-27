/**
 * The multiply tint of a `colorizeMethod="hsv_layer"` skin piece, derived from the window colour per
 * layer (`HsvLayerColor`): a grey loses `shade` of value, a colour gains `shade` of saturation and
 * loses half of it in value. A plain multiply only matches for white, so tinted borders looked too
 * light.
 */
import { parseCssHexColor, toCssHexColor } from './cssHexColor';

const clamp01 = (value: number): number => (Number.isNaN(value) || value < 0) ? 0 : (value > 1 ? 1 : value);

const rgbToHsv = (r: number, g: number, b: number): { h: number; s: number; v: number } => {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const s = (max === 0) ? 0 : (delta / max);
    let h = 0;

    if (delta !== 0) {
        if (max === r) {
            h = (g - b) / delta;

            if (g < b) h += 6;
        } else if (max === g) {
            h = ((b - r) / delta) + 2;
        } else {
            h = ((r - g) / delta) + 4;
        }

        h /= 6;
    }

    return { h, s, v: max };
};

const hsvToRgb = (h: number, s: number, v: number): [ number, number, number ] => {
    h -= Math.floor(h);

    if (s === 0) return [ v, v, v ];

    const sector = h * 6;
    const index = Math.floor(sector);
    const fraction = sector - index;
    const p = v * (1 - s);
    const q = v * (1 - (s * fraction));
    const t = v * (1 - (s * (1 - fraction)));

    switch (index % 6) {
        case 0: return [ v, t, p ];
        case 1: return [ q, v, p ];
        case 2: return [ p, v, t ];
        case 3: return [ p, q, v ];
        case 4: return [ t, p, v ];
        default: return [ v, p, q ];
    }
};

const toByte = (value: number): number => Math.round(clamp01(value) * 255);

/** 0..1 channels from `#rgb` / `#rrggbb`. */
const parseHexColor = (color: string): [ number, number, number ] => {
    const value = parseCssHexColor(color);

    if (Number.isNaN(value)) return [ 1, 1, 1 ];

    return [ ((value >> 16) & 0xff) / 255, ((value >> 8) & 0xff) / 255, (value & 0xff) / 255 ];
};

/** The tint for one shade layer, as a CSS hex colour. */
export const deriveHsvLayerColor = (color: string | undefined, shade: number): string => {
    const [ r, g, b ] = parseHexColor(color ?? '#ffffff');
    const hsv = rgbToHsv(r, g, b);

    if (Number.isNaN(shade)) shade = 0;

    if (hsv.s === 0) {
        hsv.v -= shade;
    } else {
        hsv.s = clamp01(hsv.s + shade);
        hsv.v = clamp01(hsv.v - (shade / 2));
    }

    const [ outR, outG, outB ] = hsvToRgb(hsv.h, hsv.s, hsv.v);

    return toCssHexColor((toByte(outR) << 16) | (toByte(outG) << 8) | toByte(outB));
};
