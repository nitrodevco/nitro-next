/**
 * The theme sheet as a canvas source: each sprite's rect and standalone copies cut on demand
 * (`getThemeSliceCanvas`), each made once.
 */
import { boxBlurAlpha } from './boxBlur';

/** A theme asset's rect in the sheet the window manager library's bundle carries (`theme.png`). */
export interface ThemeSprite {
    key: string;
    x: number;
    y: number;
    width: number;
    height: number;
    /** Its own bitmap when a hotel replaced it (`asset.overlays`), sliced instead of the sheet. */
    image?: CanvasImageSource;
}

interface ThemeAtlas {
    /** The decoded sheet. */
    image: CanvasImageSource;
}

let atlas: ThemeAtlas | undefined;
const sprites = new Map<string, ThemeSprite>();

/**
 * Plain slices (`TilingSprite` cannot repeat a sub-rect) and drop shadows, keyed by theme key and
 * effect and kept for the session.
 */
const sliceCanvases = new Map<string, HTMLCanvasElement>();

/** `theme-border-0-default` is the texture key `border-0-default-src`. */
const SPRITE_PREFIX = 'theme-';

/** Each sprite's own key and those the theme's `textures` alias to another (a hotel's own art). */
export const themeTextureKeys = (spriteNames: string[], aliases: Record<string, string>): [ key: string, sprite: string ][] => [
    ...spriteNames.filter(name => name.startsWith(SPRITE_PREFIX)).map(name => [ `${name.slice(SPRITE_PREFIX.length)}-src`, name ] as [ string, string ]),
    ...Object.entries(aliases),
];

/** For art loaded again (`resetThemeArtCaches`). */
export const resetThemeSprites = (): void => {
    atlas = undefined;
    sprites.clear();
    sliceCanvases.clear();
};

/** Called once by `preloadThemeAssets`. A sprite in `overlays` (by name) replaces the sheet's. */
export const registerThemeAtlas = (sheet: ThemeAtlas, frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>, aliases: Record<string, string>, overlays: ReadonlyMap<string, Pick<ThemeSprite, 'x' | 'y' | 'width' | 'height'> & { image: CanvasImageSource }> = new Map()): void => {
    atlas = sheet;

    for (const [ key, asset ] of themeTextureKeys(Object.keys(frames), aliases)) {
        const overlay = overlays.get(asset);
        const rect = frames[asset]?.frame;

        if (overlay) sprites.set(key, { key, ...overlay });
        else if (rect) sprites.set(key, { key, x: rect.x, y: rect.y, width: rect.w, height: rect.h });
    }
};

/** For a sprite that is its own bitmap (`withLibrarySkins`), registered after the sheet. */
export const registerThemeSprite = (key: string, image: HTMLCanvasElement): void => {
    sprites.set(key, { key, x: 0, y: 0, width: image.width, height: image.height, image });
};

export type ThemeSliceEffect =
    | { kind: 'plain' }
        /** Box-blurred at quality 1 on a canvas padded `pad` on every side so the blur can spread. */
    | { kind: 'shadow'; color: string; alpha: number; blurX: number; blurY: number; pad: number };

export const themeSliceEffectId = (effect: ThemeSliceEffect): string => ((effect.kind === 'shadow')
    ? `shadow:${effect.color}:${effect.alpha}:${effect.blurX}:${effect.blurY}:${effect.pad}`
    : 'plain');

/**
 * Repeats the last painted row down every empty one below. A skin need not paint its whole sheet,
 * but Flash's shadow runs down the window's full height (`frame-7`'s bottom 9 rows are unpainted). A
 * sheet painted to its last row is unchanged.
 */
const extendLastPaintedRow = (ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number, pad: number): void => {
    const image = ctx.getImageData(0, 0, canvasWidth, canvasHeight);
    const { data } = image;
    const rowIsEmpty = (y: number): boolean => {
        for (let x = 0; x < canvasWidth; x++) {
            if (data[(((y * canvasWidth) + x) * 4) + 3]) return false;
        }

        return true;
    };

    // Only the art's own rows, inside the blur padding.
    const bottom = canvasHeight - pad;

    let last = bottom - 1;

    while ((last >= pad) && rowIsEmpty(last)) last--;

    // Painted to the bottom already, or nothing painted at all.
    if ((last < pad) || (last === (bottom - 1))) return;

    const start = last * canvasWidth * 4;
    const stride = canvasWidth * 4;

    for (let y = last + 1; y < bottom; y++) data.copyWithin(y * stride, start, start + stride);

    ctx.putImageData(image, 0, 0);
};

/** A slice's rect and, for an overlaid sprite, its own bitmap. */
type SliceRect = Pick<ThemeSprite, 'x' | 'y' | 'width' | 'height' | 'image'>;

/**
 * Stacks `slices` at the first one's size, with `effect`. A shadow passes every sheet of the skin,
 * to blur the whole window's shape.
 */
const renderSliceEffect = (source: CanvasImageSource, slices: readonly SliceRect[], effect: ThemeSliceEffect): HTMLCanvasElement | undefined => {
    const [ first ] = slices;

    if (!first) return undefined;

    const { width, height } = first;
    const pad = (effect.kind === 'shadow') ? effect.pad : 0;
    const canvas = document.createElement('canvas');

    canvas.width = width + (pad * 2);
    canvas.height = height + (pad * 2);

    const ctx = canvas.getContext('2d');

    if (!ctx) return undefined;

    for (const slice of slices) ctx.drawImage(slice.image ?? source, slice.x, slice.y, slice.width, slice.height, pad, pad, slice.width, slice.height);

    if (effect.kind === 'shadow') {
        // Before the silhouette is taken, so the window's body casts a shadow too.
        extendLastPaintedRow(ctx, canvas.width, canvas.height, pad);

        // The silhouette, in the shadow's colour, faded and blurred.
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = effect.color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const { data } = image;

        for (let i = 3; i < data.length; i += 4) data[i] = Math.round(data[i] * effect.alpha);

        boxBlurAlpha(image, effect.blurX, effect.blurY);
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.putImageData(image, 0, 0);
    }

    return canvas;
};

/**
 * One theme sprite, or its shadow. Synchronous, so the first render never flashes without chrome.
 * Several keys are drawn over each other for a skin spread over sheets (`ShadowLayer`); any
 * unregistered key yields nothing.
 */
export const getThemeSliceCanvas = (key: string | readonly string[], effect: ThemeSliceEffect = { kind: 'plain' }): HTMLCanvasElement | undefined => {
    const keys = (typeof key === 'string') ? [ key ] : key;
    const slices = keys.map(name => sprites.get(name)).filter((sprite): sprite is ThemeSprite => !!sprite);

    if (!atlas || (slices.length !== keys.length) || !slices.length) return undefined;

    const cacheKey = `${keys.join('+')}|${themeSliceEffectId(effect)}`;
    const cached = sliceCanvases.get(cacheKey);

    if (cached) return cached;

    const canvas = renderSliceEffect(atlas.image, slices, effect);

    if (!canvas) return undefined;

    sliceCanvases.set(cacheKey, canvas);

    return canvas;
};
