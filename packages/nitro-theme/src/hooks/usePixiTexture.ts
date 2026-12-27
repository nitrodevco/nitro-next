/**
 * Every texture the theme draws, so no component builds one of its own:
 * - theme sprites (`usePixiTexture`), cut from the window manager sheet at boot and read
 *   synchronously;
 * - derived textures (tiling copy, shadow, silhouette, greyscale, rotation, mirror, crop), built
 *   once and kept in the `AssetManager`, outside Pixi's global `Cache`, which would hold a second
 *   reference to every canvas;
 * - a url or bundle asset name (`useTextureFromUrl`, `loadTexture`), loaded through the
 *   `AssetManager` and retried.
 */
import { GetAssetManager } from '@nitrodevco/nitro-renderer';
import { Assets, groupD8, Rectangle, Texture } from 'pixi.js';
import { useSyncExternalStore } from 'react';

import { themeHost } from '../host';
import { parseCssHexColor } from '../utils/cssHexColor';
import { isAssetName } from '../utils/isAssetName';
import { SpriteFrame } from '../utils/spriteFrame';
import { isSubtractTint, subtractTintPixels, ThemeTintMode } from '../utils/subtractTint';
import { getThemeSliceCanvas, ThemeSliceEffect, themeSliceEffectId } from '../utils/themeSprites';

const themeTextures = new Map<string, Texture>();
const croppedTextures = new Map<string, Texture>();
/** The keys of the textures derived from the theme's art (`theme:*`): dropped with it (`resetThemeTextures`). */
const themeDerivedKeys = new Set<string>();

/** Counts each time the theme's art changed while drawn (`notifyThemeArtChanged`). */
let themeArt = 0;
const themeArtListeners = new Set<() => void>();

const subscribeThemeArt = (listener: () => void) => {
    themeArtListeners.add(listener);

    return () => {
        themeArtListeners.delete(listener);
    };
};

const getThemeArt = () => themeArt;

/**
 * Says the art drawn changed in place (theme sprites registered again, or an asset manager bitmap
 * swapped by live reload): every component reading through these hooks redraws without remounting.
 */
export const notifyThemeArtChanged = (): void => {
    themeArt++;
    themeArtListeners.forEach(listener => listener());
};

/** Registers one sprite of the theme's sheet under its texture key (`preloadThemeAssets`). */
export const registerThemeTexture = (key: string, texture: Texture): void => {
    themeTextures.set(key, texture);
};

/** Forgets the theme's textures and all derived ones, so the next request finds reloaded art. */
export const resetThemeTextures = (): void => {
    themeTextures.clear();
    croppedTextures.clear();

    for (const key of themeDerivedKeys) GetAssetManager().removeTexture(key);

    themeDerivedKeys.clear();
};

/** The atlas-backed texture of a theme key, if the atlas has loaded. */
const getThemeTexture = (key: string | undefined): Texture | undefined => (key ? themeTextures.get(key) : undefined);

/** A canvas as a texture the UI owns: pixel art, and outside Pixi's global `Cache` (see the module docblock). */
export const textureFromCanvas = (canvas: HTMLCanvasElement, label: string): Texture => {
    const texture = Texture.from(canvas, true);

    texture.label = label;

    return texture;
};

/**
 * A texture built from a canvas once and kept in the `AssetManager` under `key` - the one
 * path every derived UI texture takes, so a second request for the same key finds the first.
 */
export const getOrBuildTexture = (key: string, build: () => HTMLCanvasElement | undefined): Texture | undefined => {
    const assetManager = GetAssetManager();
    const cached = assetManager.getTexture(key);

    if (cached) return cached;

    const canvas = build();

    if (!canvas) return undefined;

    const texture = textureFromCanvas(canvas, key);

    assetManager.setTexture(key, texture);

    if (key.startsWith('theme:')) themeDerivedKeys.add(key);

    return texture;
};

/**
 * A theme sprite as its own texture rather than an atlas region, which `TilingSprite` needs: it
 * cannot repeat a sub-rect of a larger source.
 */
export const getStandaloneThemeTexture = (key: string | undefined): Texture | undefined => (key
    ? getOrBuildTexture(`theme:standalone:${key}`, () => getThemeSliceCanvas(key))
    : undefined);

/**
 * A theme sprite with a `ThemeSliceEffect` (silhouette, drop shadow) as its own texture, once per
 * key and effect. Several keys are sheets drawn over one another as one shape (a skin's colorizing
 * art and its untintable pieces).
 */
const getThemeEffectTexture = (key: string | readonly string[] | undefined, effect: ThemeSliceEffect): Texture | undefined => {
    const keys = (typeof key === 'string') ? [ key ] : key;

    if (!keys?.length) return undefined;

    return getOrBuildTexture(`theme:effect:${keys.join('+')}|${themeSliceEffectId(effect)}`, () => getThemeSliceCanvas(keys, effect));
};

/**
 * A copy of any loaded texture's frame on a 2D canvas, for a per-pixel derivation. Needs a
 * source a canvas can read (an image, bitmap or canvas; a render texture yields nothing).
 */
const textureToCanvas = (texture: Texture): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | undefined => {
    const resource = texture.source.resource as CanvasImageSource | undefined;

    if (!resource || typeof resource !== 'object') return undefined;

    const { x, y, width, height } = texture.frame;
    const canvas = document.createElement('canvas');

    canvas.width = Math.max(1, Math.ceil(width));
    canvas.height = Math.max(1, Math.ceil(height));

    const ctx = canvas.getContext('2d');

    if (!ctx) return undefined;

    try {
        ctx.drawImage(resource, x, y, width, height, 0, 0, width, height);
    } catch {
        return undefined;
    }

    return { canvas, ctx };
};

/** A texture's alpha channel, one byte per texel of its frame, row by row. */
export interface TextureAlpha {
    width: number;
    height: number;
    data: Uint8Array;
}

/** `null` marks a texture whose pixels a canvas cannot read (a render texture, a tainted image). */
const alphaChannels = new WeakMap<Texture, TextureAlpha | null>();

/**
 * The alpha channel of a texture's frame, read once and kept as long as the texture. A groupD8
 * `rotate` (`getMirroredTexture`) is not applied, so pass the unmirrored texture and mirror the
 * coordinates. `undefined` when the pixels cannot be read.
 */
export const getTextureAlpha = (texture: Texture): TextureAlpha | undefined => {
    const cached = alphaChannels.get(texture);

    if (cached !== undefined) return cached ?? undefined;

    const drawn = textureToCanvas(texture);
    let alpha: TextureAlpha | null = null;

    if (drawn) {
        try {
            const { width, height } = drawn.canvas;
            const pixels = drawn.ctx.getImageData(0, 0, width, height).data;
            const data = new Uint8Array(width * height);

            for (let i = 0; i < data.length; i++) data[i] = pixels[(i * 4) + 3];

            alpha = { width, height, data };
        } catch {
            alpha = null;
        }
    }

    alphaChannels.set(texture, alpha);

    return alpha ?? undefined;
};

/**
 * The alpha (0-255) under `(x, y)` in `alpha`'s frame, or 0 off it (`BitmapData.getPixel32(x, y) >>>
 * 24`).
 */
export const alphaAt = (alpha: TextureAlpha, x: number, y: number): number => {
    const u = Math.floor(x);
    const v = Math.floor(y);

    if (u < 0 || v < 0 || u >= alpha.width || v >= alpha.height) return 0;

    return alpha.data[(v * alpha.width) + u];
};

/** Derived textures of sources the `AssetManager` doesn't hold (a caller's own render), kept only as long as the source is. */
const transientDerived = new WeakMap<Texture, Map<string, Texture>>();

/**
 * One derived texture per source and variant. A source the `AssetManager` holds gets it registered
 * there as `derived:<source>|<variant>`; any other keeps it in a `WeakMap`, so it goes with the
 * source.
 */
const getDerivedTexture = (texture: Texture, variant: string, derive: (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void): Texture | undefined => {
    const build = () => {
        const drawn = textureToCanvas(texture);

        if (!drawn) return undefined;

        derive(drawn.ctx, drawn.canvas);

        return drawn.canvas;
    };
    const label = texture.label;

    if (label && GetAssetManager().getTexture(label) === texture) return getOrBuildTexture(`derived:${label}|${variant}`, build);

    let byVariant = transientDerived.get(texture);
    const cached = byVariant?.get(variant);

    if (cached) return cached;

    const canvas = build();

    if (!canvas) return undefined;

    const derived = textureFromCanvas(canvas, `${label ?? 'texture'} (${variant})`);

    if (!byVariant) {
        byVariant = new Map();
        transientDerived.set(texture, byVariant);
    }

    byVariant.set(variant, derived);

    return derived;
};

/**
 * A solid-colour silhouette, one per texture and colour: a dynamic style's etching under a bitmap,
 * or the white the `+77` brightening adds over it.
 */
export const getTextureSilhouette = (texture: Texture, color: string): Texture | undefined => getDerivedTexture(texture, `silhouette:${color}`, (ctx, canvas) => {
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
});

/**
 * A loaded texture with the `subtract` tint of `color` (`#rrggbb`) baked in (`subtractTintPixels`),
 * drawn untinted: one per texture + colour.
 */
export const getTextureSubtractTinted = (texture: Texture, color: string): Texture | undefined => getDerivedTexture(texture, `subtract:${color}`, (ctx, canvas) => {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);

    subtractTintPixels(image.data, parseCssHexColor(color));
    ctx.putImageData(image, 0, 0);
});

/**
 * What a layer draws `texture` with for its tint: the texture and the colour as a multiply `tint`,
 * or for `subtract` the tinted copy untinted - the texture itself until its pixels can be read.
 */
export const tintedLayerTexture = (texture: Texture, tintColor: string | undefined, tintMode: ThemeTintMode | undefined): { texture: Texture; tint: string | undefined } => {
    if (!tintColor || !isSubtractTint(tintMode)) return { texture, tint: tintColor };

    const tinted = getTextureSubtractTinted(texture, tintColor);

    return tinted ? { texture: tinted, tint: undefined } : { texture, tint: tintColor };
};

/** The client's `BitmapDataRenderer` greyscale weights (Rec. 709 luminance): the grey of `r, g, b` (0-255). */
export const greyscaleLuminance = (r: number, g: number, b: number): number => Math.round((r * 0.212671) + (g * 0.71516) + (b * 0.072169));

/**
 * A texture reduced to luminance (a bitmap's `greyscale` variable), alpha kept. Flash's
 * `ColorMatrixFilter` rows are the window colour times these weights, so the grey copy still takes
 * the ordinary multiply `tint`.
 */
export const getTextureGreyscale = (texture: Texture): Texture | undefined => getDerivedTexture(texture, 'greyscale', (ctx, canvas) => {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const { data } = image;

    for (let i = 0; i < data.length; i += 4) {
        const grey = greyscaleLuminance(data[i], data[i + 1], data[i + 2]);

        data[i] = grey;
        data[i + 1] = grey;
        data[i + 2] = grey;
    }

    ctx.putImageData(image, 0, 0);
});

/**
 * A bitmap's `rotation` variable: turned about its centre within the same size (the overhang is cut
 * off), unsmoothed, and before any scaling, as in Flash.
 */
export const getTextureRotated = (texture: Texture, degrees: number): Texture | undefined => getDerivedTexture(texture, `rotate:${degrees}`, (ctx, canvas) => {
    const copy = document.createElement('canvas');

    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext('2d')?.drawImage(canvas, 0, 0);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((degrees / 180) * Math.PI);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);
    ctx.drawImage(copy, 0, 0);
});

const mirroredTextures = new WeakMap<Texture, Map<number, Texture>>();

/**
 * A texture mirrored on either or both axes, sharing its source. The flip is the groupD8 `rotate`
 * because a negative sprite scale would flip it about its corner, out of its box.
 */
export const getMirroredTexture = (texture: Texture, flipX: boolean, flipY: boolean): Texture => {
    if (!flipX && !flipY) return texture;

    const rotate = flipX && flipY ? groupD8.W : (flipX ? groupD8.MIRROR_HORIZONTAL : groupD8.MIRROR_VERTICAL);
    let byRotate = mirroredTextures.get(texture);
    const cached = byRotate?.get(rotate);

    if (cached) return cached;

    const mirrored = new Texture({
        source: texture.source,
        frame: texture.frame.clone(),
        orig: texture.orig.clone(),
        trim: texture.trim?.clone(),
        rotate: groupD8.add(texture.rotate, rotate),
        label: texture.label ? `${texture.label} (mirror:${rotate})` : undefined,
    });

    if (!byRotate) {
        byRotate = new Map();
        mirroredTextures.set(texture, byRotate);
    }

    byRotate.set(rotate, mirrored);

    return mirrored;
};

/**
 * A sub-frame of a texture, sharing its source and cached per source and rect. Registered in the
 * `AssetManager`, so a derivation of the crop has a stable key too.
 */
export const getCroppedTexture = (base: Texture, frame: SpriteFrame): Texture => {
    const x = base.frame.x + frame.x;
    const y = base.frame.y + frame.y;
    const cacheKey = `${base.uid}|${x},${y},${frame.width},${frame.height}`;
    const cached = croppedTextures.get(cacheKey);

    if (cached) return cached;

    const texture = new Texture({ source: base.source, frame: new Rectangle(x, y, frame.width, frame.height) });
    const assetManager = GetAssetManager();

    if (base.label && assetManager.getTexture(base.label) === base) assetManager.setTexture(`${base.label}@${frame.x},${frame.y},${frame.width},${frame.height}`, texture);

    croppedTextures.set(cacheKey, texture);

    return texture;
};

const textureCache = new Map<string, Promise<Texture | undefined>>();
const RETRY_DELAYS_MS = [ 500, 1500, 4000 ];

/**
 * Resolves a url through the shared asset manager. `AssetManager.downloadAsset` resolves `false`
 * rather than rejecting, so a failed url resolves `undefined` and is evicted so the next call
 * retries.
 */
export const loadTexture = (url: string): Promise<Texture | undefined> => {
    const cached = textureCache.get(url);

    if (cached) return cached;

    const promise = (async () => {
        let texture = GetAssetManager().getTexture(url);

        // A bundle asset name, not a url; an on-demand bundle is loaded first. A name in neither is
        // a typo or a missing build, and its `undefined` stays cached so the retry loop does not
        // chase it.
        if (!texture && isAssetName(url)) {
            const bundle = themeHost().lazyBundleForAsset(url);

            if (bundle && await themeHost().loadAssetBundle(bundle)) texture = GetAssetManager().getTexture(url);

            return texture;
        }

        if (!texture && (url.startsWith('data:') || url.startsWith('blob:'))) {
            // `AssetManager.downloadAsset` routes by file extension, which a data/blob URL
            // doesn't have (a generated thumbnail, an extracted render) - Pixi's own loader
            // detects those by mime type instead.
            try {
                texture = await Assets.load<Texture>(url);

                if (texture) GetAssetManager().setTexture(url, texture);
            } catch {
                texture = undefined;
            }

            if (!texture) textureCache.delete(url);

            return texture;
        }

        if (!texture) {
            await GetAssetManager().downloadAsset(url);

            texture = GetAssetManager().getTexture(url);

            if (!texture) textureCache.delete(url);
        }

        return texture;
    })();

    textureCache.set(url, promise);

    return promise;
};

/**
 * Forgets what a url loaded (`removeAsset`), for a picture replaced at the same address (a retaken
 * room thumbnail). Not destroyed: a sprite may still draw it until its component reads the url
 * again.
 */
export const forgetTextureUrl = (url: string): void => {
    textureCache.delete(url);
    GetAssetManager().removeTexture(url);
};

/**
 * `forgetTextureUrl` once the server has replaced the picture, refetching first: a proxy
 * (Cloudflare's browser cache TTL) can make the browser keep the old answer, even a 404, for hours.
 * A failed refetch still forgets.
 */
export const reloadTextureUrl = async (url: string): Promise<void> => {
    try {
        await fetch(url, { cache: 'reload' });
    } catch {
        // Offline or refused: the next download tries again.
    }

    forgetTextureUrl(url);
};

/**
 * A url's texture through the shared asset manager; UI and room share one renderer, so it is
 * uploaded once. Retries with backoff so a mounted component is not left blank.
 */
export const useTextureFromUrl = (url: string | undefined): Texture | undefined => {
    // Read straight from the asset manager, so a cached texture shows on the first render and a url
    // change never shows the previous one.
    const getSnapshot = () => (url ? GetAssetManager().getTexture(url) : undefined);

    // Subscribing is what starts the download; a finished load is the change to re-read.
    const subscribe = (onChange: () => void) => {
        if (!url || GetAssetManager().getTexture(url)) return () => {};

        let cancelled = false;
        let timeoutId: ReturnType<typeof setTimeout> | undefined;

        const attempt = (retriesLeft: number) => {
            void loadTexture(url).then((result) => {
                if (cancelled) return;

                if (result) {
                    onChange();
                } else if (retriesLeft > 0) {
                    const delay = RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - retriesLeft];

                    timeoutId = setTimeout(() => attempt(retriesLeft - 1), delay);
                }
            });
        };

        attempt(RETRY_DELAYS_MS.length);

        return () => {
            cancelled = true;
            clearTimeout(timeoutId);
        };
    };

    useSyncExternalStore(subscribeThemeArt, getThemeArt);

    return useSyncExternalStore(subscribe, getSnapshot);
};

export interface PixiTextureOptions {
    /** A texture with its own source (for `TilingSprite`) - see `getStandaloneThemeTexture`. */
    standalone?: boolean;
}

/** Development builds: what is told each theme key a component draws (`watchThemeDraws`). */
let drawWatcher: ((themeKey: string) => void) | undefined;

/**
 * Development builds only (compiled out in production): `watcher` is told every theme key a
 * component draws, on each render, for the overlay check (`utils/assetOverlayCheck.ts`). `undefined`
 * stops it.
 */
export const watchThemeDraws = (watcher: ((themeKey: string) => void) | undefined): void => {
    drawWatcher = watcher;
};

/**
 * A theme asset key's (`'border-9-default-src'`) texture, read synchronously. `undefined` until the
 * theme has loaded, and for a key the sheet lacks.
 */
export const usePixiTexture = (themeKey: string | undefined, options?: PixiTextureOptions): Texture | undefined => {
    // Read on every render: the compiler would cache a key's texture, but art changed in place is
    // another texture under the same key.
    'use no memo';

    if (import.meta.env.DEV && themeKey) drawWatcher?.(themeKey);

    useSyncExternalStore(subscribeThemeArt, getThemeArt);

    return options?.standalone ? getStandaloneThemeTexture(themeKey) : getThemeTexture(themeKey);
};

/** A theme key with an effect applied, as a texture - cut out of the sheet once per key + effect. */
export const usePixiEffectTexture = (themeKey: string | readonly string[] | undefined, effect: ThemeSliceEffect): Texture | undefined => {
    'use no memo';

    useSyncExternalStore(subscribeThemeArt, getThemeArt);

    return getThemeEffectTexture(themeKey, effect);
};
