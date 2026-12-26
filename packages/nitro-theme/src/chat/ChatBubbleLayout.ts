/**
 * Where the parts of a chat bubble go: `ChatStyleParts`, the measuring half of the Flash `ChatStyle`
 * (what a style's regpoints and flags say of its bitmaps), and `computeChatBubbleLayout`, the size
 * arithmetic of `PooledChatBubble.recreate`.
 *
 * Both read only the bitmaps' sizes, so the bitmaps may be the client's Pixi textures or the images
 * and canvases of Nitro Studio's chat bubble page. That page loads no Pixi and no room engine: this
 * module imports neither, nor nitro-api.
 */
import { chatBubbleMaxHeight } from './ChatConstants';
import type { ChatStyleFlags, ChatStylePoint, ChatStyleRect, ChatStyleRegPoints } from './ChatStyleDefinitions';

/** `PooledChatBubble`'s pointer margins - how far inside the bubble's left / right edge the pointer stays, unless the style's `pointerXMargins` says otherwise. */
const POINTER_DEFAULT_MARGIN_LEFT = 28;
const POINTER_DEFAULT_MARGIN_RIGHT = 15;

/** Where the wired speech visibility mark (build 140's `UnknownDisplayObject_b03ae7`) sits: out of the bubble's top left corner. */
const SPEECH_VISIBILITY_MARK_X = -3;
const SPEECH_VISIBILITY_MARK_Y = -2;

/** What the layout reads of a bitmap. */
export interface ChatStyleBitmap {
    readonly width: number;
    readonly height: number;
}

/** The bitmaps the layout measures. */
export interface ChatStylePartBitmaps<T extends ChatStyleBitmap> {
    base: T;
    pointer?: T;
    emblem?: T;
    emblemMultiline?: T;
}

export interface ChatStyleNineSliceBorders {
    leftWidth: number;
    topHeight: number;
    rightWidth: number;
    bottomHeight: number;
}

/** What a bubble's layout needs from its style. */
export interface IChatStyleParts<T extends ChatStyleBitmap = ChatStyleBitmap> {
    readonly isSystemStyle: boolean;
    /** `[b]` / `[red]` ... markup is applied, and the icon is centred on the bubble's height. */
    readonly isNotification: boolean;
    /** No name prefix, no pointer, and clicking the bubble does nothing. */
    readonly isAnonymous: boolean;
    /** Left / top / right / bottom padding around the text (Flash stored them as a Rectangle's x/y/width/height). */
    readonly textFieldMargins: ChatStyleRect;
    /** How far neighbours may overlap this bubble's art (left / top / right / bottom, same encoding). */
    readonly overlap: ChatStyleRect;
    /** The bitmap the background is cut from, untinted. */
    readonly baseTexture: T;
    readonly pointerTexture: T | undefined;
    /** `base bitmap height - pointerY`: the pointer's top sits this far above the bubble's bottom edge. */
    readonly pointerOffsetY: number;
    /** `getPointerLeftMargin` - the style's own `pointerXMargins[0]`, else `fallback`. */
    getPointerLeftMargin(fallback: number): number;
    /** `getPointerRightMargin` - the style's own `pointerXMargins[1]`, else `fallback`. */
    getPointerRightMargin(fallback: number): number;
    /** Where the speaker's head (or the style's icon) is centred; `undefined` when the style shows no face. */
    readonly faceOffset: ChatStylePoint | undefined;
    /** `getEmblem` - the badge drawn over the background (the staff hexagon's), its multi-line variant once the text wraps. */
    getEmblem(multiline: boolean): T | undefined;
    getEmblemOffset(multiline: boolean): ChatStylePoint | undefined;
    /** The nine-slice borders (`9sliceXY` / `9sliceWH`) of the base bitmap. */
    readonly nineSliceBorders: ChatStyleNineSliceBorders;
    /**
     * `usePixelPerfectNineSlice`: Flash's `ManualNineSliceSprite`, whose size is rounded to whole
     * pixels and never smaller than its fixed borders. The port draws every style with a
     * nearest-neighbour `NineSliceSprite`, which is what that class does; the flag adds its sizing.
     */
    readonly usePixelPerfectNineSlice: boolean;
}

export class ChatStyleParts<T extends ChatStyleBitmap> implements IChatStyleParts<T> {
    private readonly _regPoints: ChatStyleRegPoints;
    private readonly _flags: ChatStyleFlags;
    private readonly _bitmaps: ChatStylePartBitmaps<T>;

    constructor(regPoints: ChatStyleRegPoints, flags: ChatStyleFlags, bitmaps: ChatStylePartBitmaps<T>) {
        this._regPoints = regPoints;
        this._flags = flags;
        this._bitmaps = bitmaps;
    }

    public get isSystemStyle(): boolean {
        return this._flags.systemStyle ?? false;
    }

    public get isNotification(): boolean {
        return this._flags.notification ?? false;
    }

    public get isAnonymous(): boolean {
        return this._regPoints.anonymous ?? false;
    }

    public get usePixelPerfectNineSlice(): boolean {
        return this._regPoints.usePixelPerfectNineSlice ?? false;
    }

    public get textFieldMargins(): ChatStyleRect {
        return this._regPoints.textFieldMargins;
    }

    public get overlap(): ChatStyleRect {
        // Flash leaves a style without `overlapRect` at `null`, which every reader takes as no overlap.
        return this._regPoints.overlapRect ?? { x: 0, y: 0, width: 0, height: 0 };
    }

    public get baseTexture(): T {
        return this._bitmaps.base;
    }

    public get pointerTexture(): T | undefined {
        return this.isAnonymous ? undefined : this._bitmaps.pointer;
    }

    public get pointerOffsetY(): number {
        return this._bitmaps.base.height - (this._regPoints.pointerY ?? 0);
    }

    public getPointerLeftMargin(fallback: number): number {
        const margins = this._regPoints.pointerXMargins;

        return (margins && (margins.length >= 1)) ? margins[0] : fallback;
    }

    public getPointerRightMargin(fallback: number): number {
        const margins = this._regPoints.pointerXMargins;

        return (margins && (margins.length >= 2)) ? margins[1] : fallback;
    }

    public get faceOffset(): ChatStylePoint | undefined {
        return this._regPoints.faceXY;
    }

    public getEmblem(multiline: boolean): T | undefined {
        if (multiline && this.emblemMultilineOffset) return this._bitmaps.emblemMultiline;

        return this.emblemOffset ? this._bitmaps.emblem : undefined;
    }

    public getEmblemOffset(multiline: boolean): ChatStylePoint | undefined {
        if (multiline && this.emblemMultilineOffset) return this.emblemMultilineOffset;

        return this.emblemOffset;
    }

    // An emblem needs both its regpoint and its bitmap (`hasConfig(...) && hasAsset(...)`).
    private get emblemOffset(): ChatStylePoint | undefined {
        return this._bitmaps.emblem ? this._regPoints.emblemXY : undefined;
    }

    private get emblemMultilineOffset(): ChatStylePoint | undefined {
        return this._bitmaps.emblemMultiline ? this._regPoints.emblemMultilineXY : undefined;
    }

    public get nineSliceBorders(): ChatStyleNineSliceBorders {
        const grid = this._regPoints.scale9;
        const { width, height } = this._bitmaps.base;

        return {
            leftWidth: grid.x,
            topHeight: grid.y,
            rightWidth: Math.max(0, width - (grid.x + grid.width)),
            bottomHeight: Math.max(0, height - (grid.y + grid.height)),
        };
    }
}

export interface ChatBubbleLayout<T extends ChatStyleBitmap = ChatStyleBitmap> {
    /** The nine-sliced background's size. */
    width: number;
    height: number;
    /** The art's full extent, pointer and face included (Flash `Sprite.width/height`). */
    bubbleWidth: number;
    bubbleHeight: number;
    /** `PooledChatBubble.displayedHeight`: the extent capped at `int(108 * chatFontSizeScale)`, system styles excepted. */
    limitedHeight: number;
    textX: number;
    textY: number;
    /** Text taller than the height cap is clipped to this box (at `textX`/`textY`). */
    clip: { width: number; height: number } | undefined;
    pointerY: number | undefined;
    /** `getPointerLeftMargin(28)` / `getPointerRightMargin(15)` - the pointer's x is clamped to `[left, width - right]`. */
    pointerMarginLeft: number;
    pointerMarginRight: number;
    face: { x: number; y: number; width: number; height: number; cropTop: number } | undefined;
    /** The style's emblem - its multi-line variant once the text wraps - drawn over the background. */
    emblem: { texture: T; x: number; y: number } | undefined;
    /** The speech visibility mark, which sticks out of the bubble's corner: its place is negative. */
    mark: { x: number; y: number } | undefined;
    /** `ChatBubble.overlap`: the style's, its top lowered by what the mark sticks out above the bubble. */
    overlap: ChatStyleRect;
}

export interface ChatBubbleLayoutInput<T extends ChatStyleBitmap = ChatStyleBitmap> {
    style: IChatStyleParts<T>;
    textWidth: number;
    textHeight: number;
    /** `TextField.numLines`: more than one picks the style's multi-line emblem. */
    lineCount: number;
    /** The wrap width the room's bubble-width setting maps to. */
    maxWidth: number;
    minHeight?: number;
    faceWidth?: number;
    faceHeight?: number;
    /** `chatFontSizeScale` when the bubble was built - it sets the height cap `recreate` works with. */
    fontSizeScale: number;
    /**
     * `chatFontSizeScale` now: `displayedHeight` reads the component's scale each time it is
     * asked, so a bubble built before the setting changed is stacked by the new cap.
     */
    displayFontSizeScale: number;
    /** Whether the line has a speech visibility mark. */
    marked?: boolean;
}

/** The size arithmetic of `PooledChatBubble.recreate` - pure, so a bubble can lay itself out in a memo. */
export const computeChatBubbleLayout = <T extends ChatStyleBitmap>({ style, textWidth, textHeight, lineCount, maxWidth, minHeight = -1, faceWidth, faceHeight, fontSizeScale, displayFontSizeScale, marked = false }: ChatBubbleLayoutInput<T>): ChatBubbleLayout<T> => {
    const margins = style.textFieldMargins;
    const base = style.baseTexture;
    const pointerHeight = style.pointerTexture?.height ?? 0;
    const maxHeight = chatBubbleMaxHeight(fontSizeScale);

    let width = Math.min(maxWidth, (textWidth + margins.x) + margins.width);
    // `var height:int`: the exact `textHeight` (13.4 for a line of Ubuntu 12) and the margins, truncated.
    let height = Math.trunc((textHeight + margins.y) + margins.height);

    if (!style.isSystemStyle) height = Math.min(maxHeight, height);

    if (minHeight !== -1) height = Math.max(minHeight, height);

    width = Math.max(width, base.width);
    height = Math.max(height, base.height);

    if (style.usePixelPerfectNineSlice) {
        // `ManualNineSliceSprite.width/height`: whole pixels, never narrower than the fixed borders.
        const borders = style.nineSliceBorders;

        width = Math.max(borders.leftWidth + borders.rightWidth, Math.round(width));
        height = Math.max(borders.topHeight + borders.bottomHeight, Math.round(height));
    }

    // Everything but the face, which a notification style re-centres on this extent afterwards.
    let bubbleWidth = width;
    let bubbleHeight = height;

    const multiline = (lineCount > 1);
    const emblemTexture = style.getEmblem(multiline);
    const emblemOffset = style.getEmblemOffset(multiline);
    const emblem = (emblemTexture && emblemOffset) ? { texture: emblemTexture, x: emblemOffset.x, y: emblemOffset.y } : undefined;

    if (emblem) {
        bubbleWidth = Math.max(bubbleWidth, emblem.x + emblem.texture.width);
        bubbleHeight = Math.max(bubbleHeight, emblem.y + emblem.texture.height);
    }

    let pointerY: number | undefined;

    if (style.pointerTexture) {
        pointerY = height - style.pointerOffsetY;
        bubbleHeight = Math.max(bubbleHeight, pointerY + pointerHeight);
    }

    const textX = margins.x;
    const textY = margins.y;

    bubbleHeight = Math.max(bubbleHeight, textY + textHeight + margins.height);

    let face: ChatBubbleLayout<T>['face'];

    if (style.faceOffset && faceWidth && faceHeight) {
        // Flash kept the bottom `height` rows of an over-tall head.
        const cropTop = (faceHeight > height) ? (faceHeight - height) : 0;
        const shownHeight = faceHeight - cropTop;
        let x = style.faceOffset.x - (faceWidth / 2);
        let y = Math.max(1, style.faceOffset.y - (shownHeight / 2));

        if (style.isNotification) {
            // Centred on the whole sprite as it stands, face included; half a pixel left; and
            // lifted by half the pointer when there is one (`bot_rentable`).
            const spriteHeight = Math.max(bubbleHeight, y + shownHeight);

            y = Math.max(1, (spriteHeight / 2) - (shownHeight / 2));
            x -= 0.5;

            if (!style.isAnonymous) y -= (pointerHeight / 2) - 1;
        }

        face = { x, y, width: faceWidth, height: shownHeight, cropTop };
        bubbleWidth = Math.max(bubbleWidth, x + faceWidth);
        bubbleHeight = Math.max(bubbleHeight, y + shownHeight);
    }

    const overlap = { ...style.overlap };

    // Added after the face was centred; the sprite's bounds grow by what sticks out.
    if (marked) {
        bubbleWidth -= SPEECH_VISIBILITY_MARK_X;
        bubbleHeight -= SPEECH_VISIBILITY_MARK_Y;
        overlap.y -= SPEECH_VISIBILITY_MARK_Y;
    }

    const clip = (!style.isSystemStyle && (textHeight > maxHeight))
        ? { width: textWidth + 5, height: maxHeight - margins.height }
        : undefined;

    return {
        width,
        height,
        bubbleWidth,
        bubbleHeight,
        limitedHeight: style.isSystemStyle ? bubbleHeight : Math.min(chatBubbleMaxHeight(displayFontSizeScale), bubbleHeight),
        textX,
        textY,
        clip,
        pointerY,
        pointerMarginLeft: style.getPointerLeftMargin(POINTER_DEFAULT_MARGIN_LEFT),
        pointerMarginRight: style.getPointerRightMargin(POINTER_DEFAULT_MARGIN_RIGHT),
        face,
        emblem,
        mark: marked ? { x: SPEECH_VISIBILITY_MARK_X, y: SPEECH_VISIBILITY_MARK_Y } : undefined,
        overlap,
    };
};
