/**
 * Types for the chat style catalogue (`ChatStyleLibrary`): `chatstyles_xml` (every style id, its
 * asset id and flags) merged with each style's `style_<assetId>_regpoints`, plus two id predicates.
 * `regPoints` carries exactly the keys the style's file has, so an absent key is absent in Flash too
 * and gets the library's default. Every style has the bitmaps `chat_bubble_base`,
 * `chat_bubble_pointer` and `selector_preview`, plus whatever `bitmaps` lists.
 *
 * The catalogue is not compiled into the client. Each style's folder holds a `chat_definition.json`
 * beside its bitmaps (`{ id, flags, regPoints, bitmaps }`, the folder name being the `assetId`).
 * Nitro Studio collects them into one `chat-style-definitions.json` in the
 * `habbo-free-flow-chat-com` bundle, which `ChatStyleLibrary` reads.
 *
 * Carried by hand: `scripts/drift/chat_styles.py` diffs every style, field and bitmap against the
 * client, so keep this in step after a revision bump.
 */

export interface ChatStylePoint {
    x: number;
    y: number;
}

export interface ChatStyleRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * One `style_<assetId>_regpoints` file. Optional keys are the ones `ChatStyleLibrary` checks for
 * before reading.
 */
export interface ChatStyleRegPoints {
    /** The stretchable part of the base bitmap (`9sliceXY` + `9sliceWH`). */
    scale9: ChatStyleRect;
    /** The row of the base bitmap the pointer's top sits on (`pointerY`); not read for anonymous styles. */
    pointerY?: number;
    /**
     * How close to the bubble's left / right edge the pointer may go (`pointerXMargins`; Flash
     * defaults 28 and 15).
     */
    pointerXMargins?: number[];
    /** Where the speaker's head (or the style's own icon) is centred (`faceXY`); no face without it. */
    faceXY?: ChatStylePoint;
    /** Where `chat_bubble_color` is darkened onto the base with the speaker's chest colour (`colorXY`). */
    colorXY?: ChatStylePoint;
    /** No name prefix, no pointer, and the bubble can't be clicked. */
    anonymous?: boolean;
    /** Padding around the text field: left, top, right, bottom. */
    textFieldMargins: ChatStyleRect;
    /** Flash default: `0`. */
    textColorRGB?: number;
    /** Flash default: `Volter`. */
    fontFace?: string;
    /** Flash default: `9`. */
    fontSize?: number;
    /** How far neighbouring bubbles may overlap this one's art: left, top, right, bottom. */
    overlapRect?: ChatStyleRect;
    /** The `a:link` / `a:hover` / `a:active` colours; each defaults to the text colour. */
    linkColorRGB?: number;
    linkHoverColorRGB?: number;
    linkActiveColorRGB?: number;
    /** Nine-slice by copying patches (`ManualNineSliceSprite`) instead of Flash's `scale9Grid`. */
    usePixelPerfectNineSlice?: boolean;
    /** Where `chat_bubble_emblem` is drawn over the background. */
    emblemXY?: ChatStylePoint;
    /** Where `chat_bubble_emblem_multiline` replaces it once the text wraps. */
    emblemMultilineXY?: ChatStylePoint;
}

/** The `<style>` attributes of `chatstyles_xml`; an absent attribute is `false`. */
export interface ChatStyleFlags {
    systemStyle?: boolean;
    /** Only pickable once the account owns it (`UserPurchasableChatStylesMessage`). */
    purchasable?: boolean;
    hcOnly?: boolean;
    /** Staff (security level 4+) may pick it regardless of club or ambassador status. */
    staffOverrideable?: boolean;
    allowHTML?: boolean;
    ambassadorOnly?: boolean;
    /** A notification bubble: `[b]`/`[red]`... markup in the text and the icon centred vertically. */
    notification?: boolean;
}

/** The bitmaps only some styles have. */
export type ChatStyleOptionalBitmap = 'chat_bubble_color' | 'icon' | 'chat_bubble_emblem' | 'chat_bubble_emblem_multiline';

export type ChatStyleAssetFile = 'chat_bubble_base' | 'chat_bubble_pointer' | 'selector_preview' | ChatStyleOptionalBitmap;

export interface ChatStyleDefinition {
    id: number;
    assetId: string;
    flags: ChatStyleFlags;
    regPoints: ChatStyleRegPoints;
    bitmaps: ChatStyleOptionalBitmap[];
}

/** Defaults for the text keys a regpoints file may leave out. */
export const CHAT_STYLE_DEFAULT_TEXT_COLOR = 0;
export const CHAT_STYLE_DEFAULT_FONT_FACE = 'Volter';
export const CHAT_STYLE_DEFAULT_FONT_SIZE = 9;

/** The style every unknown id falls back to. */
export const CHAT_STYLE_DEFAULT_ID = 0;

/** A style's bitmap by the name it has in its library's bundle: the library's `style_<assetId>_<file>`, after the library. */
export const chatStyleAssetName = (assetId: string, file: ChatStyleAssetFile): string => `habbo-free-flow-chat-com-style_${assetId}_${file}`;

/** Ids 1000-9999 are NFT styles, pickable only when the account holds one. */
export const isNftChatStyle = (styleId: number): boolean => (styleId >= 1000) && (styleId <= 9999);

/** Everything under 1000 comes with the client. */
export const isStaticChatStyle = (styleId: number): boolean => (styleId < 1000);
