/**
 * A Flash `TextFormat` and the `TextField` rendering properties set with it: everything that decides
 * how a string rasterizes.
 */
import { AntiAliasType, ColorTransform, EtchingPosition, GridFitType, NormalPenLayout, StageQuality } from './air32/types';

export interface FlashTextFormat {
    /** `Volter`, `Volter Bold`, `Ubuntu` or `UbuntuCondensed` - see `FLASH_FONT_FACES`. */
    fontFamily: string;
    /** Whole pixels; the exact renderer has no fractional sizes. */
    fontSize: number;
    bold: boolean;
    italic: boolean;
    underline: boolean;
    /** `0xRRGGBB`. */
    color: number;
    /** Must stay 0 for the exact renderer. */
    letterSpacing: number;
    leading: number;
    antiAliasType: AntiAliasType;
    gridFitType: GridFitType;
    /** `TextField.thickness`, -200 to 200. */
    thickness: number;
    /** `TextField.sharpness`, -400 to 400. */
    sharpness: number;
    kerning: boolean;
    /** The stage quality the field is drawn at - see `DEFAULT_FLASH_TEXT_FORMAT`. Only normal anti-aliasing reads it. */
    stageQuality: StageQuality;
    /** Where a normal anti-aliased run puts its glyphs - see `DEFAULT_FLASH_TEXT_FORMAT`. */
    normalPenLayout: NormalPenLayout;
    colorTransform: ColorTransform | null;
    /** `0xAARRGGBB` - the skin's one pixel etching; advanced anti-aliasing only. */
    etchingColor: number | null;
    etchingPosition: EtchingPosition | null;
}

/**
 * The face part of a format: what a raw `fontFamily` override resolves to before it is folded into a
 * named style's format (see `flashFaceOverride` in `utils/textStyles.ts`).
 */
export type FlashTextFace = Pick<FlashTextFormat, 'fontFamily' | 'bold' | 'italic'>;

/**
 * The `TextField` vars a `<text>` layout declares over its style's format, by the names
 * `TextController.createPropertySetterTable` gives them. All optional: the style's value stays where
 * the element declares none. `font_face`, `font_size` and `text_color` travel in `textOptions` as
 * `fontFamily`, `fontSize` and `fill` instead.
 */
export type FlashTextFieldOverrides = Partial<Pick<
    FlashTextFormat,
    'bold' | 'italic' | 'underline' | 'letterSpacing' | 'leading'
    | 'antiAliasType' | 'gridFitType' | 'thickness' | 'sharpness' | 'kerning'
    | 'etchingColor' | 'etchingPosition'
>>;

/**
 * What a `TextField` renders with when its style names nothing else.
 *
 * `stageQuality` is `low` because the client sets `stage.quality = "low"` at start-up (`HabboAir`),
 * and window text is drawn into its bitmap at the stage's quality. Advanced anti-aliasing (Ubuntu,
 * Illumina) ignores it.
 *
 * `normalPenLayout` is `units`, not the `twips` of Sulake's JavaScript layout, which floors every
 * advance to whole twips. That puts Volter glyphs slightly left of where AIR does: smeared columns
 * at high quality, a pixel short at low. `units` matches a Flash screenshot pixel for pixel. The
 * renderer's own default stays `twips` because the golden corpus pins Sulake's renderer.
 */
export const DEFAULT_FLASH_TEXT_FORMAT: Readonly<FlashTextFormat> = Object.freeze({
    fontFamily: 'Volter',
    fontSize: 9,
    bold: false,
    italic: false,
    underline: false,
    color: 0x000000,
    letterSpacing: 0,
    leading: 0,
    antiAliasType: 'advanced',
    gridFitType: 'pixel',
    thickness: 0,
    sharpness: 0,
    kerning: true,
    stageQuality: 'low',
    normalPenLayout: 'units',
    colorTransform: null,
    etchingColor: null,
    etchingPosition: null,
});

export const normalizeFlashTextFormat = (format?: Partial<FlashTextFormat> | null): FlashTextFormat => ({ ...DEFAULT_FLASH_TEXT_FORMAT, ...(format ?? {}) });

/**
 * A named style's format with an element's overrides on top, in `TextController.setTextFormatting`'s
 * order: the style, the declared `TextField` vars, `font_face`, then `font_size` and `text_color`. A
 * face alias adds weight and slant but does not clear them, as Flash's `font_face` sets only the
 * family.
 *
 * Both drawing (`useFlashTextCanvas`) and a `TextInput`'s caret and selection measurements use this,
 * so they cannot drift apart.
 */
export const resolveFlashTextFormat = ({ style, field, face, fontSize, color }: {
    style?: Partial<FlashTextFormat>;
    field?: FlashTextFieldOverrides;
    face?: FlashTextFace;
    fontSize?: number;
    /** `0xRRGGBB`. */
    color?: number;
}): FlashTextFormat => normalizeFlashTextFormat({
    ...style,
    ...(field ?? {}),
    ...(face ? { fontFamily: face.fontFamily, ...(face.bold ? { bold: true } : {}), ...(face.italic ? { italic: true } : {}) } : {}),
    ...((fontSize !== undefined) ? { fontSize } : {}),
    ...((color !== undefined) ? { color } : {}),
});
