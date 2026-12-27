/**
 * The theme's text styles: Flash style names, their browser-text fallbacks, a window theme's default
 * style, when an override still draws exactly and what a theme or hotel replaces
 * (`setTextStyleOverrides`, `setFontFaceOverrides`). See docs/text.md.
 */
import { TextDropShadow, TextStyle, TextStyleOptions } from 'pixi.js';

import type { FlashTextFace, FlashTextFieldOverrides, FlashTextFormat, HabboTextStyleName } from '../font/flash-text';
import { DEFAULT_FLASH_TEXT_FORMAT } from '../font/flash-text/flashTextFormat';
import { markTextStylesChanged } from '../font/flash-text/FlashTextRenderer';
import { HABBO_TEXT_STYLES } from '../font/flash-text/habboTextStyles';
import { toCssHexColor } from './cssHexColor';

/** Where a text sits vertically in a box taller than it. */
export type TextVerticalAlign = 'top' | 'middle' | 'bottom';

export const textObjectPosition = (align: TextStyleOptions['align'] | undefined, verticalAlign: TextVerticalAlign | undefined): `${'left' | 'center' | 'right'} ${'top' | 'center' | 'bottom'}` => {
    const horizontal = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left';
    const vertical = verticalAlign === 'top' ? 'top' : verticalAlign === 'bottom' ? 'bottom' : 'center';

    return `${horizontal} ${vertical}`;
};

/** What a bare `dropShadow: true` resolves to. */
export const TEXT_DROP_SHADOW: TextDropShadow = {
    alpha: 0.3,
    angle: Math.PI / 4,
    blur: 0,
    color: 0x000000,
    distance: 1,
};

/**
 * Ubuntu's weights and slants have single-face aliases (`flashFonts.ts`), as has `Volter Bold`; the
 * rest use `fontWeight` / `fontStyle`.
 */
const browserFace = (fontFamily: string, bold: boolean, italic: boolean): { fontFamily: string; fontWeight?: 'bold'; fontStyle?: 'italic' } => {
    if (fontFamily === 'Ubuntu' && (bold || italic)) return { fontFamily: `Ubuntu${bold ? 'Bold' : ''}${italic ? 'Italics' : ''}` };
    if (fontFamily === 'Volter Bold') return { fontFamily: 'VolterBold', ...(italic && { fontStyle: 'italic' }) };

    return { fontFamily, ...(bold && { fontWeight: 'bold' }), ...(italic && { fontStyle: 'italic' }) };
};

/** `browserFace` reversed: each face a raw `fontFamily` can name. */
const FLASH_FACES: Readonly<Record<string, FlashTextFace>> = {
    Ubuntu: { fontFamily: 'Ubuntu', bold: false, italic: false },
    UbuntuBold: { fontFamily: 'Ubuntu', bold: true, italic: false },
    UbuntuItalics: { fontFamily: 'Ubuntu', bold: false, italic: true },
    UbuntuBoldItalics: { fontFamily: 'Ubuntu', bold: true, italic: true },
    UbuntuCondensed: { fontFamily: 'UbuntuCondensed', bold: false, italic: false },
    Volter: { fontFamily: 'Volter', bold: false, italic: false },
    VolterBold: { fontFamily: 'Volter Bold', bold: false, italic: false },
    'Volter Bold': { fontFamily: 'Volter Bold', bold: false, italic: false },
};

/**
 * The captured face a raw `fontFamily` asks for, so it folds into the named style's Flash format.
 * `undefined` for a family no `FLASH_FONT_FACES` covers.
 */
export const flashFaceOverride = (fontFamily: TextStyleOptions['fontFamily']): FlashTextFace | undefined =>
    (typeof fontFamily === 'string') ? FLASH_FACES[fontFamily] : undefined;

/**
 * A theme text style as Pixi canvas text needs it, the fallback when the exact renderer cannot take
 * it (`ThemeText`).
 */
export interface ThemeTextStyle {
    fontFamily: string;
    fontSize: number;
    fontWeight?: 'bold';
    fontStyle?: 'italic';
    color?: string;
}

/** Read off `HABBO_TEXT_STYLES`, so the fallback cannot drift from the Flash renderer's format. */
const habboTextStyle = (habboKey: HabboTextStyleName): ThemeTextStyle => {
    const format: Partial<FlashTextFormat> = HABBO_TEXT_STYLES[habboKey];

    return {
        ...browserFace(format.fontFamily ?? 'Volter', !!format.bold, !!format.italic),
        fontSize: format.fontSize ?? 9,
        ...(format.color !== undefined && { color: toCssHexColor(format.color) }),
    };
};

/**
 * The Flash client's style name (`u_regular`, `il_button`), the one spelling for
 * `HABBO_TEXT_STYLES`, the `textStyle` prop and a layout's `text_style` var, so they cannot drift.
 */
export type TextStyleKey = HabboTextStyleName;

/** Derived from `HABBO_TEXT_STYLES`, so it follows the generated table. */
export const TEXT_STYLES = Object.fromEntries(
    (Object.keys(HABBO_TEXT_STYLES) as TextStyleKey[]).map(key => [ key, habboTextStyle(key) ]),
) as Readonly<Record<TextStyleKey, ThemeTextStyle>>;

/**
 * Another style's name, taken whole (`"u_regular": "regular"`), or the `FlashTextFormat` fields to
 * change over its own.
 */
export type TextStyleOverride = TextStyleKey | Partial<FlashTextFormat>;

export type TextStyleOverrides = Partial<Record<TextStyleKey, TextStyleOverride>>;

/**
 * In the order applied: `theme` is the window manager bundle's `text-styles.json` (the client takes
 * styles from that library's style sheet), then `hotel`, the config's `text.styles.overrides`.
 */
export type TextStyleOverrideSource = 'theme' | 'hotel';

const SOURCES: TextStyleOverrideSource[] = [ 'theme', 'hotel' ];

/** Dropped when the styles change. */
const cache = new Map<TextStyleKey, TextStyle>();

const SHIPPED_TEXT_STYLES: Readonly<Record<TextStyleKey, Partial<FlashTextFormat>>> = { ...HABBO_TEXT_STYLES };

const textStyleOverrides: Record<TextStyleOverrideSource, TextStyleOverrides> = { theme: {}, hotel: {} };

/** From an object or its JSON text, keeping only known styles and fields. */
const readTextStyleOverrides = (value: unknown): TextStyleOverrides => {
    if (typeof value === 'string') {
        try {
            value = JSON.parse(value);
        } catch {
            return {};
        }
    }

    if (!value || (typeof value !== 'object') || Array.isArray(value)) return {};

    const overrides: TextStyleOverrides = {};

    for (const [ key, override ] of Object.entries(value as Record<string, unknown>)) {
        if (!(key in SHIPPED_TEXT_STYLES)) continue;

        if (typeof override === 'string') {
            if (override in SHIPPED_TEXT_STYLES) overrides[key as TextStyleKey] = override as TextStyleKey;
        } else if (override && (typeof override === 'object')) {
            overrides[key as TextStyleKey] = Object.fromEntries(Object.entries(override).filter(([ field ]) => field in DEFAULT_FLASH_TEXT_FORMAT));
        }
    }

    return overrides;
};

/**
 * Replaces the source's overrides (an empty or unreadable table clears them) and rebuilds every
 * style, each source over the ones before. Drawn texts keep the old format, so set it before views
 * draw: config at start-up, theme as its bundle loads (`preloadThemeAssets`).
 */
export const setTextStyleOverrides = (source: TextStyleOverrideSource, value: unknown): void => {
    textStyleOverrides[source] = readTextStyleOverrides(value);

    let formats: Record<TextStyleKey, Partial<FlashTextFormat>> = { ...SHIPPED_TEXT_STYLES };

    for (const layer of SOURCES) {
        const previous = formats;

        formats = { ...previous };

        for (const [ key, override ] of Object.entries(textStyleOverrides[layer]) as [ TextStyleKey, TextStyleOverride ][]) {
            formats[key] = (typeof override === 'string') ? previous[override] : { ...previous[key], ...override };
        }
    }

    const styles = HABBO_TEXT_STYLES as Record<TextStyleKey, Partial<FlashTextFormat>>;
    const fallbacks = TEXT_STYLES as Record<TextStyleKey, ThemeTextStyle>;

    for (const key of Object.keys(SHIPPED_TEXT_STYLES) as TextStyleKey[]) {
        styles[key] = formats[key];
        fallbacks[key] = habboTextStyle(key);
    }

    cache.clear();
    markTextStylesChanged();
};

/**
 * For a face a layout names itself (`font_face`), which no style override reaches: another face
 * (`"Ubuntu": "Volter"`) or `FlashTextFormat` fields.
 */
export type FontFaceOverride = string | Partial<FlashTextFormat>;

/** By the face as layouts name it (`Ubuntu bold`, `Volter Bold`). */
export type FontFaceOverrides = Record<string, Partial<FlashTextFormat>>;

const fontFaceOverrides: Record<TextStyleOverrideSource, FontFaceOverrides> = { theme: {}, hotel: {} };

/** From an object or its JSON text, keeping only faces and format fields. */
const readFontFaceOverrides = (value: unknown): FontFaceOverrides => {
    if (typeof value === 'string') {
        try {
            value = JSON.parse(value);
        } catch {
            return {};
        }
    }

    if (!value || (typeof value !== 'object') || Array.isArray(value)) return {};

    const overrides: FontFaceOverrides = {};

    for (const [ face, override ] of Object.entries(value as Record<string, unknown>)) {
        if (typeof override === 'string') {
            if (override.length) overrides[face] = { fontFamily: override };
        } else if (override && (typeof override === 'object')) {
            overrides[face] = Object.fromEntries(Object.entries(override).filter(([ field ]) => field in DEFAULT_FLASH_TEXT_FORMAT));
        }
    }

    return overrides;
};

/**
 * Replaces the source's face overrides (empty or unreadable clears): `theme` is the bundle's
 * `text-faces.json`, `hotel` the config's `text.faces.overrides`, which wins. Read by
 * `templateTextFormat`; set before views draw, as drawn text keeps its face.
 */
export const setFontFaceOverrides = (source: TextStyleOverrideSource, value: unknown): void => {
    fontFaceOverrides[source] = readFontFaceOverrides(value);

    markTextStylesChanged();
};

/** `undefined` when neither changes it. */
export const fontFaceOverride = (face: string): Partial<FlashTextFormat> | undefined => fontFaceOverrides.hotel[face] ?? fontFaceOverrides.theme[face];

/**
 * For the canvas fallback, with the layout's `font_face`, `bold` and `italic` applied. A face alias
 * adds its weight and slant rather than clearing them, as `font_face` does in Flash.
 */
export const browserFaceOverride = (textStyle: TextStyleKey, face: FlashTextFace | undefined, field: FlashTextFieldOverrides | undefined): { fontFamily: string; fontWeight?: 'bold'; fontStyle?: 'italic' } => {
    const style: Partial<FlashTextFormat> = HABBO_TEXT_STYLES[textStyle];

    return browserFace(
        face?.fontFamily ?? style.fontFamily ?? 'Volter',
        field?.bold ?? (face?.bold || !!style.bold),
        field?.italic ?? (face?.italic || !!style.italic),
    );
};

/** For a text with no style of its own (`TextStyleManager.getStyle("regular")`). */
export const DEFAULT_TEXT_STYLE: TextStyleKey = 'regular';

/**
 * The exact renderer's style: a raw `fontFamily` / `fontSize` override is the style's format with
 * face or size swapped, as Flash applies `font_face` and `font_size`. `undefined` for an uncaptured
 * family or non-numeric size, which falls back to the browser. `ThemeText` draws and `TextInput`
 * measures caret and selection by it, so they agree.
 */
export const resolveFlashStyle = (textStyle: TextStyleKey | undefined, textOptions: TextStyleOptions | undefined): TextStyleKey | undefined => {
    if (textOptions?.fontSize !== undefined && typeof textOptions.fontSize !== 'number') return undefined;

    if (textOptions?.fontFamily && !flashFaceOverride(textOptions.fontFamily)) return undefined;

    return textStyle ?? DEFAULT_TEXT_STYLE;
};

/**
 * The default text style of a window's `style` id, by its theme, used when a variant names none:
 * - Volter (0-2): `regular`;
 * - Ubuntu (3-7): `u_regular`;
 * - Illumina Light / Dark (100-199 / 200-299): `il_regular`;
 * - Misc (10000-10007): `u_regular`.
 */
export const themeDefaultTextStyle = (style: string | number | undefined): TextStyleKey => {
    const id = Number(style);

    if (!Number.isFinite(id)) return DEFAULT_TEXT_STYLE;

    if ((id >= 3 && id < 8) || (id >= 10000 && id < 10008)) return 'u_regular';

    if (id >= 100 && id < 300) return 'il_regular';

    return DEFAULT_TEXT_STYLE;
};

/** For the canvas fallback, with `overrides`; the bare style is made once and kept. */
export const getPixiTextStyle = (key: TextStyleKey, overrides?: TextStyleOptions): TextStyle => {
    const { color, ...base } = TEXT_STYLES[key];
    const options: TextStyleOptions = color ? { fill: color, ...base } : base;

    if (!overrides) {
        let style = cache.get(key);

        if (!style) {
            style = new TextStyle(options);
            cache.set(key, style);
        }

        return style;
    }

    // Spread as is, `undefined` would replace the style's value (`fill: undefined` draws nothing).
    const set = Object.fromEntries(Object.entries(overrides).filter(([ , value ]) => value !== undefined)) as TextStyleOptions;

    return new TextStyle({ ...options, ...set });
};
