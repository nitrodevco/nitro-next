/**
 * A template text's field size (gutters included), laid out as `ThemeText` draws it, so the rect
 * `layoutTemplate` gives is the one its drawing fills.
 */
import { FLASH_TEXT_GUTTER, FlashTextFieldOverrides, FlashTextFormat, FlashTextRenderer, FlashTextStyleSheet, HABBO_TEXT_STYLES, parseFlashTextMarkup, renderFlashTextCanvas, resolveFlashTextFormat } from '../font/flash-text';
import { resolveMarkupFace } from '../hooks/useFlashTextCanvas';
import { capturedFontFace, flashFaceOverride, fontFaceOverride, TextStyleKey, themeDefaultTextStyle } from '../utils';
import type { TemplateElement } from './templateData';
import type { TemplateTextSize } from './templateLayout';

const KNOWN_TEXT_STYLES = new Set(Object.keys(HABBO_TEXT_STYLES));

/** The style a `text_style` variable names, or `undefined` when it names none the client has. */
export const knownTemplateTextStyle = (textStyle: unknown): TextStyleKey | undefined => (typeof textStyle === 'string' && KNOWN_TEXT_STYLES.has(textStyle) ? textStyle as TextStyleKey : undefined);

/** The text style an element draws in: its `text_style`, else its window style's default. */
export const templateTextStyle = (element: TemplateElement): TextStyleKey => knownTemplateTextStyle(element.vars.text_style) ?? themeDefaultTextStyle(element.style);

/**
 * The override face a theme or hotel sets (`setFontFaceOverrides`) for the text's `font_face`,
 * `undefined` when there is none. A label reads only its style and colour.
 */
const templateFaceOverride = (element: TemplateElement): Partial<FlashTextFormat> | undefined => {
    const face = element.vars.font_face;

    return (element.tag !== 'label') && (typeof face === 'string') && face.length ? fontFaceOverride(face) : undefined;
};

/**
 * The text's `font_size` over its style's size, and the size its code set (`codeSize`) over both.
 * Not Flash's: a face override's size wins over `font_size`, as a theme using a bitmap font sets the
 * size it is drawn at.
 */
export const templateFontSize = (element: TemplateElement, codeSize?: number): number | undefined => {
    const size = Number(element.vars.font_size);
    const overridden = templateFaceOverride(element)?.fontSize;

    if (typeof overridden === 'number' && overridden > 0) return overridden;
    if (codeSize !== undefined) return codeSize;

    return element.vars.font_size !== undefined && Number.isFinite(size) && size > 0 ? size : undefined;
};

export const templateTextFontSize = (element: TemplateElement): number | undefined => templateFontSize(element) ?? HABBO_TEXT_STYLES[templateTextStyle(element)]?.fontSize;

/**
 * Vars that reach the `TextField` even when falsy. `TextController.setTextFormatting` re-applies the
 * style over every other falsy property, so `sharpness="0"` or `leading="0"` is the style's own
 * value.
 */
const VAR_COUNTS_WHEN_FALSY = new Set([ 'bold', 'italic', 'underline', 'font_face', 'antialias_type', 'grid_fit_type', 'etching_color', 'etching_position' ]);

/** The `TextField` fields a face override may set over the layout's own vars (`FlashTextFieldOverrides`). */
const FACE_OVERRIDE_FIELDS: readonly (keyof FlashTextFieldOverrides)[] = [ 'bold', 'italic', 'underline', 'letterSpacing', 'leading', 'antiAliasType', 'gridFitType', 'thickness', 'sharpness', 'kerning', 'etchingColor', 'etchingPosition' ];

/**
 * A text's format vars over its style, as `ThemeText` takes them. A label (`TextLabelController`)
 * reads only its style and colour.
 *
 * Not Flash's: an overridden face (`setFontFaceOverrides`) is drawn with the override's other fields
 * over the layout's vars.
 */
export const templateTextFormat = (element: TemplateElement): { fontFamily?: string; flash: FlashTextFieldOverrides } => {
    if (element.tag === 'label') return { flash: {} };

    const vars = element.vars;
    const applies = (key: string): boolean => {
        const value = vars[key];

        if (value === undefined) return false;

        return VAR_COUNTS_WHEN_FALSY.has(key) || (!!value && value !== 'false' && value !== '0');
    };
    const bool = (key: string) => vars[key] === true || vars[key] === 'true';
    const num = (key: string) => Number(vars[key]);
    const str = (key: string) => (typeof vars[key] === 'string' ? vars[key] : undefined);
    const faceOverride = templateFaceOverride(element);
    const face = applies('font_face') ? (faceOverride?.fontFamily ?? str('font_face')) : undefined;
    // `setGridFitType` records nothing, so a later `text_style` puts an advanced style's grid fit
    // back to `pixel`, unless an `antialias_type` came first. Vars apply in document order.
    const order = Object.keys(vars);
    const at = (key: string) => (order.includes(key) ? order.indexOf(key) : Infinity);
    const gridFitReset = order.includes('text_style')
        && HABBO_TEXT_STYLES[templateTextStyle(element)]?.antiAliasType === 'advanced'
        && at('text_style') > at('grid_fit_type')
        && at('antialias_type') > at('text_style');
    const flash: FlashTextFieldOverrides = {};

    if (applies('bold')) flash.bold = bool('bold');
    if (applies('italic')) flash.italic = bool('italic');
    if (applies('underline')) flash.underline = bool('underline');
    if (applies('spacing')) flash.letterSpacing = num('spacing');
    if (applies('leading')) flash.leading = num('leading');
    if (applies('antialias_type')) flash.antiAliasType = vars.antialias_type === 'normal' ? 'normal' : 'advanced';
    if (applies('grid_fit_type') && !gridFitReset) flash.gridFitType = str('grid_fit_type') as FlashTextFieldOverrides['gridFitType'];
    if (applies('thickness')) flash.thickness = num('thickness');
    if (applies('sharpness')) flash.sharpness = num('sharpness');
    if (applies('kerning')) flash.kerning = bool('kerning');
    if (applies('etching_color')) flash.etchingColor = num('etching_color');
    if (applies('etching_position')) flash.etchingPosition = str('etching_position') as FlashTextFieldOverrides['etchingPosition'];

    for (const field of FACE_OVERRIDE_FIELDS) {
        if (faceOverride?.[field] !== undefined) (flash as Record<string, unknown>)[field] = faceOverride[field];
    }

    // The layout's `font_face` names (`Ubuntu bold`, `Volter Bold`) as the faces `flashFaceOverride` knows them.
    return { fontFamily: face ? (capturedFontFace(face) ?? face) : undefined, flash };
};

/** A text with `ITextWindow.bold` as its code set it (`TemplateBinding.bold`), so it measures as it draws. */
export const withBoundBold = (element: TemplateElement, bold: boolean | undefined): TemplateElement => ((bold === undefined) ? element : { ...element, vars: { ...element.vars, bold } });

/** The wrap width `ThemeText` is given for a field `fieldWidth` wide: inside its gutters. */
export const templateWrapWidth = (fieldWidth: number) => Math.max(1, fieldWidth - (FLASH_TEXT_GUTTER * 2));

// Sizes cached by font revision, style, size, wrap and text, so a caption is not rasterised again on
// each layout, and one that fell back for a loading glyph is measured again once it lands.
const MAX_CACHED = 2000;
const cache = new Map<string, TemplateTextSize | undefined>();

/** The texts whose caption is the field's `htmlText` (`FormattedTextController`, `HTMLTextController`), drawn as markup. */
export const isMarkupTemplateText = (element: TemplateElement) => element.tag === 'formatted_text' || element.tag === 'html';

/**
 * The field size of `text` in `element`'s style, parsed as markup for a markup text or when `markup`
 * says so (its code set `htmlText`). `wrapWidth` is the field's width when it wraps. A `styleSheet`
 * or `codeSize` the code set counts too.
 */
export const measureTemplateText = (element: TemplateElement, text: string, wrapWidth: number | undefined, markup: boolean = isMarkupTemplateText(element), styleSheet?: FlashTextStyleSheet, codeSize?: number): TemplateTextSize | undefined => {
    const style = templateTextStyle(element);
    const fontSize = templateFontSize(element, codeSize);
    const { fontFamily, flash } = templateTextFormat(element);
    const key = `${FlashTextRenderer.revision}\n${markup ? 'markup' : 'plain'}\n${style}\n${fontSize ?? ''}\n${fontFamily ?? ''}\n${JSON.stringify(flash)}\n${wrapWidth ?? ''}\n${styleSheet ? JSON.stringify(styleSheet) : ''}\n${text}`;

    if (cache.has(key)) return cache.get(key);

    const format = resolveFlashTextFormat({ style: HABBO_TEXT_STYLES[style], field: flash, face: flashFaceOverride(fontFamily), fontSize });
    const content = markup ? parseFlashTextMarkup(text, format, { resolveFace: resolveMarkupFace, styleSheet }) : text;
    const rendered = content.length ? renderFlashTextCanvas(content, format, wrapWidth === undefined ? {} : { wordWrap: true, wrapWidth: templateWrapWidth(wrapWidth) }) : null;
    // The field's own size, not its bitmap's: `TextController` floors `TextField.width` and `height` into the window.
    const size = rendered ? { width: rendered.fieldWidth ?? rendered.width, height: rendered.fieldHeight ?? rendered.height, textWidth: rendered.textWidth, textHeight: rendered.textHeight } : undefined;

    if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value);

    cache.set(key, size);

    return size;
};

/**
 * The field size with no text: the two gutters wide, one line plus gutters high, floored.
 * `undefined` while the style's face has no metrics.
 */
export const measureEmptyTemplateText = (element: TemplateElement): { width: number; height: number } | undefined => {
    const fontSize = templateFontSize(element);
    const { fontFamily, flash } = templateTextFormat(element);
    const format = resolveFlashTextFormat({ style: HABBO_TEXT_STYLES[templateTextStyle(element)], field: flash, face: flashFaceOverride(fontFamily), fontSize });
    const metrics = FlashTextRenderer.metrics(format);

    if (!metrics) return undefined;

    return { width: FLASH_TEXT_GUTTER * 2, height: Math.floor(metrics.ascent + metrics.descent + (FLASH_TEXT_GUTTER * 2)) };
};
