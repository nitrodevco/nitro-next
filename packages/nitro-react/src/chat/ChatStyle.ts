import { GetAssetManager } from '@nitrodevco/nitro-renderer';
import { CHAT_STYLE_DEFAULT_FONT_FACE, CHAT_STYLE_DEFAULT_FONT_SIZE, CHAT_STYLE_DEFAULT_TEXT_COLOR, ChatStyleDefinition, ChatStyleParts, IChatStyleParts } from '@nitrodevco/nitro-theme/chat';
import { Texture } from 'pixi.js';

import { destroyOwnedTexture, RetainedCache, toCssHexColor } from '#base/utils';

import { ChatBubbleTint, subtractChatBubbleTint } from './chatBubbleTheme';

/** Tinted backgrounds kept per style - past this the least recently used colour is rebuilt on demand. */
const MAX_TINTED_BACKGROUNDS = 32;

/** What a chat bubble needs from its style - the Flash `IChatStyle` + `IChatStyleInternal` pair. */
export interface IChatStyle extends IChatStyleParts<Texture> {
    readonly id: number;
    readonly assetId: string;
    readonly isPurchasable: boolean;
    readonly isHcOnly: boolean;
    readonly isAmbassadorOnly: boolean;
    readonly isStaffOverrideable: boolean;
    readonly allowHTML: boolean;
    readonly textColor: number;
    readonly linkColor: number;
    readonly fontFace: string;
    readonly fontSize: number;
    /** A style-provided picture that replaces the speaker's head (bot bubbles, notifications). */
    readonly iconTexture: Texture | undefined;
    readonly selectorPreviewTexture: Texture | undefined;
    /** The bitmap the background nine-slice is cut from; `color` tints the colour layer where the style has one. */
    getBackgroundTexture(color?: number): Texture;
    /**
     * Holds a background from `getBackgroundTexture` while it is drawn - the tinted ones are a capped
     * cache, which would otherwise destroy one still on screen. `useChatBackgroundTexture` does this.
     */
    retainBackgroundTexture(texture: Texture): void;
    releaseBackgroundTexture(texture: Texture): void;
}

export interface ChatStyleTextures {
    base: Texture;
    pointer?: Texture;
    color?: Texture;
    selectorPreview?: Texture;
    icon?: Texture;
    emblem?: Texture;
    emblemMultiline?: Texture;
}

/**
 * Blits one texture onto a canvas at `(x, y)`, for the compositing `createBackground` does.
 *
 * The rect matters: a bundled bitmap is a region of its bundle's packed sheet, not a texture that
 * owns its source, so drawing `texture.source.resource` whole puts the top-left corner of the
 * whole chat style sheet in the bubble instead of the style's own art. `texture.frame` is where
 * this one actually sits in it.
 */
const drawTexture = (ctx: CanvasRenderingContext2D, texture: Texture, x: number, y: number): boolean => {
    const resource = (texture.source as { resource?: unknown }).resource as CanvasImageSource | undefined;

    if (!resource || (typeof resource !== 'object')) return false;

    const { x: sx, y: sy, width, height } = texture.frame;

    ctx.drawImage(resource, sx, sy, width, height, x, y, width, height);

    return true;
};

/**
 * One entry of the Flash `ChatStyleLibrary` - a port of `ChatStyle`: the style's bitmaps plus the
 * regpoints that say how they fit together (nitro-theme's `ChatStyleParts`: pointer row and x
 * margins, face, emblems, text margins), its font and the `chatstyles_xml` flags.
 * `getBackgroundTexture` reproduces
 * `ChatStyle.getNewBackgroundSprite(color)`: with a `chat_bubble_color` layer, that bitmap is
 * colour-transformed to the speaker's chest colour and DARKEN-blended onto a copy of the base;
 * `nineSliceBorders` says how the result is nine-sliced along the `9slice` grid. Tinted results are kept per colour in the
 * `AssetManager` (`chat:style:<asset>|<colour>`), most recent `MAX_TINTED_BACKGROUNDS` colours
 * - a room full of people wearing the same shirt composes the bitmap once, and a parade of
 * colours doesn't accumulate a texture each.
 */
export class ChatStyle extends ChatStyleParts<Texture> implements IChatStyle {
    private readonly _definition: ChatStyleDefinition;
    private readonly _textures: ChatStyleTextures;
    /** Not Flash's: how the colour layer takes the colour - a theme's `chat.bubbles` (`multiply` is Flash's). */
    private readonly _tint: ChatBubbleTint;
    /** By colour; past the cap the least recently used one nothing draws is rebuilt on demand. */
    private readonly _tintedBackgrounds = new RetainedCache<number, Texture>(MAX_TINTED_BACKGROUNDS, (color, texture) => this.freeTintedBackground(color, texture));

    constructor(definition: ChatStyleDefinition, textures: ChatStyleTextures, tint: ChatBubbleTint = 'multiply') {
        super(definition.regPoints, definition.flags, textures);

        this._definition = definition;
        this._textures = textures;
        this._tint = tint;
    }

    public dispose(): void {
        this._tintedBackgrounds.clear();
    }

    private tintedBackgroundKey(color: number): string {
        return `chat:style:${this._definition.assetId}|${color.toString(16).padStart(6, '0')}`;
    }

    private freeTintedBackground(color: number, texture: Texture): void {
        if (GetAssetManager().getTexture(this.tintedBackgroundKey(color)) === texture) GetAssetManager().removeTexture(this.tintedBackgroundKey(color));

        destroyOwnedTexture(texture);
    }

    public retainBackgroundTexture(texture: Texture): void {
        if (texture !== this._textures.base) this._tintedBackgrounds.retain(texture);
    }

    public releaseBackgroundTexture(texture: Texture): void {
        if (texture !== this._textures.base) this._tintedBackgrounds.release(texture);
    }

    public get id(): number {
        return this._definition.id;
    }

    public get assetId(): string {
        return this._definition.assetId;
    }

    public get definition(): ChatStyleDefinition {
        return this._definition;
    }

    public get isPurchasable(): boolean {
        return this._definition.flags.purchasable ?? false;
    }

    public get isHcOnly(): boolean {
        return this._definition.flags.hcOnly ?? false;
    }

    public get isAmbassadorOnly(): boolean {
        return this._definition.flags.ambassadorOnly ?? false;
    }

    public get isStaffOverrideable(): boolean {
        return this._definition.flags.staffOverrideable ?? false;
    }

    public get allowHTML(): boolean {
        return this._definition.flags.allowHTML ?? false;
    }

    public get textColor(): number {
        return this._definition.regPoints.textColorRGB ?? CHAT_STYLE_DEFAULT_TEXT_COLOR;
    }

    public get linkColor(): number {
        return this._definition.regPoints.linkColorRGB ?? this.textColor;
    }

    public get fontFace(): string {
        return this._definition.regPoints.fontFace ?? CHAT_STYLE_DEFAULT_FONT_FACE;
    }

    public get fontSize(): number {
        return this._definition.regPoints.fontSize ?? CHAT_STYLE_DEFAULT_FONT_SIZE;
    }

    /** Every bitmap the style owns, for the library's one-time `nearest` pass. */
    public get textures(): Texture[] {
        const { base, pointer, color, selectorPreview, icon, emblem, emblemMultiline } = this._textures;

        return [ base, pointer, color, selectorPreview, icon, emblem, emblemMultiline ].filter((texture): texture is Texture => !!texture);
    }

    public get iconTexture(): Texture | undefined {
        return this._textures.icon;
    }

    public get selectorPreviewTexture(): Texture | undefined {
        return this._textures.selectorPreview;
    }

    public getBackgroundTexture(color: number = 0xffffff): Texture {
        const colorLayer = this._textures.color;

        if (!colorLayer) return this._textures.base;

        const key = color & 0xffffff;
        const cached = this._tintedBackgrounds.get(key);

        if (cached) return cached;

        const width = this._textures.base.width;
        const height = this._textures.base.height;
        const canvas = document.createElement('canvas');

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');

        if (!ctx) return this._textures.base;

        ctx.imageSmoothingEnabled = false;

        if (!drawTexture(ctx, this._textures.base, 0, 0)) return this._textures.base;

        // Flash: `draw(colorBitmap, null, ColorTransform(r, g, b), BlendMode.DARKEN)` - the colour
        // bitmap multiplied by the colour, keeping its own alpha, darkened onto the base copy.
        const tinted = document.createElement('canvas');

        tinted.width = colorLayer.width;
        tinted.height = colorLayer.height;

        const tintCtx = tinted.getContext('2d');

        if (!tintCtx) return this._textures.base;

        tintCtx.imageSmoothingEnabled = false;

        if (!drawTexture(tintCtx, colorLayer, 0, 0)) return this._textures.base;

        if (this._tint === 'subtract') {
            const pixels = tintCtx.getImageData(0, 0, tinted.width, tinted.height);

            subtractChatBubbleTint(pixels.data, key);
            tintCtx.putImageData(pixels, 0, 0);
        } else {
            tintCtx.globalCompositeOperation = 'multiply';
            tintCtx.fillStyle = toCssHexColor(key);
            tintCtx.fillRect(0, 0, tinted.width, tinted.height);
            tintCtx.globalCompositeOperation = 'destination-in';
            drawTexture(tintCtx, colorLayer, 0, 0);
        }

        // Flash's `draw` passes no matrix: the layer lands at 0,0 whatever `colorXY` says (the
        // library reads it into the style and nothing reads it back).
        ctx.globalCompositeOperation = 'darken';
        ctx.drawImage(tinted, 0, 0);
        ctx.globalCompositeOperation = 'source-over';

        // Owned here (not by Pixi's global `Cache`), registered with the asset manager.
        const texture = Texture.from(canvas, true);

        GetAssetManager().setTexture(this.tintedBackgroundKey(key), texture);
        this._tintedBackgrounds.set(key, texture);

        return texture;
    }
}
