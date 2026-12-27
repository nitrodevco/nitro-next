/**
 * The client's `.nitro` asset bundles: where they are, which are fetched before the first view
 * renders, and how a bundled bitmap is named.
 *
 * The client ships no bitmap: each is a Flash library's, which turbo-admin publishes in that
 * library's template bundle (`loadTemplateBundle`), named `<library>-<asset>`, the name
 * `LayoutImage` builds from `<library>/<asset>.png`. Loading a bundle hands its bitmaps to the
 * shared `AssetManager`, so the room engine and the UI share one decoded, GPU-uploaded copy. What
 * the client does ship is its fonts, packed by `scripts/build-asset-bundles.ts`.
 */
import { GetConfigValue, GetTemplateBundleUrl, NitroLogger } from '@nitrodevco/nitro-api';
import { DownloadTemplateBundle, GetAssetManager } from '@nitrodevco/nitro-renderer';
import { ASSET_OVERLAYS_KEY } from '@nitrodevco/nitro-theme';

import { applyAssetOverlays, forgetAssetOverlays } from './assetOverlays';

/** Where the bundles this repo builds and ships are, when the hotel's config names no other place. */
const DEFAULT_BUNDLE_URL = '/assets/bundles/%name%.nitro';

/**
 * What the client cannot draw its first frame without. The window manager's library carries the UI
 * theme and most of the art the views draw; the room cannot draw its chat and avatar additions
 * without the chat styles' and the avatar render library's.
 *
 * Left out: `font-faces`, only the browser's fallback for a string the exact text renderer cannot
 * take, which `preloadFlashFonts` starts in the background, and the room object visualization
 * library, which the room engine loads (`VariableFxAssetLibrary`).
 */
const DEFAULT_PRELOAD = [ 'fonts', 'habbo-window-manager-com', 'habbo-free-flow-chat-com', 'habbo-avatar-render-lib' ];

/**
 * The libraries of windows a player is likely to open that nothing on screen at login draws from,
 * the inventory's first: it is the largest (1.5 MB) and the one opened most.
 */
const BACKGROUND_LIBRARIES = [ 'habbo-inventory-com', 'habbo-catalog-com', 'habbo-quest-engine-com', 'habbo-games-com' ];

/** Tells a bundle asset name from a url. */
export { isAssetName } from '@nitrodevco/nitro-theme';

/**
 * What every library's name, and so its bundle's, starts with. None of the client's own bundles'
 * does.
 */
const LIBRARY_PREFIX = 'habbo-';

/**
 * The not-preloaded bundle an asset belongs to: a Flash library's bitmap is in the library's
 * template bundle (`habbo-room-ui-com-roomtools_gear` is `habbo-room-ui-com`'s). A Flash asset name
 * has no `-`, so the library is everything before the last one. `undefined` for any other name.
 *
 * A texture request for one loads the bundle first (`loadTexture`), so a window opening for the
 * first time pulls in its art and the caller never names a bundle.
 */
export const lazyBundleForAsset = (name: string): string | undefined => {
    const end = name.lastIndexOf('-');

    return (name.startsWith(LIBRARY_PREFIX) && (end > 0)) ? name.slice(0, end) : undefined;
};

/**
 * Where a bundle is fetched from; `undefined` for a library's when the config names no url. A
 * library's bundle is `asset.bundles.templates`'s, with `%libname%` the library, or the url a theme
 * pack names for it in `asset.bundles.templates.overrides` (`GetTemplateBundleUrl`).
 */
export const assetBundleUrl = (name: string): string | undefined => {
    if (name.startsWith(LIBRARY_PREFIX)) return GetTemplateBundleUrl(name);

    return (GetConfigValue<string>('asset.bundles.other') ?? DEFAULT_BUNDLE_URL).replace('%name%', name);
};

/**
 * Fetches a bundle, or joins the fetch already in flight for it, so it is safe to call on every
 * render path that needs one. `false` without a request for a library's bundle when the config
 * names no url for it.
 *
 * A library's bundle a theme pack's url fails to load comes from the hotel's own url instead
 * (`DownloadTemplateBundle`). The hotel's `asset.overlays` for the bundle are over its bitmaps by
 * the time it resolves (`applyAssetOverlays`).
 */
export const loadAssetBundle = async (name: string): Promise<boolean> => {
    const url = name.startsWith(LIBRARY_PREFIX) ? undefined : assetBundleUrl(name);
    const loaded = name.startsWith(LIBRARY_PREFIX) ? !!await DownloadTemplateBundle(name) : (!!url && !!await GetAssetManager().downloadAssetBundle(name, url));

    if (loaded) await applyAssetOverlays(name, GetConfigValue(ASSET_OVERLAYS_KEY));

    return loaded;
};

/**
 * Drops a bundle that is done with and frees its textures on the GPU. Nothing may still draw from
 * it.
 */
export const unloadAssetBundle = (name: string): void => {
    GetAssetManager().removeAssetBundle(name);
    forgetAssetOverlays(name);
};

/**
 * A Flash library's window templates and all its bitmaps, in a bundle named after it at
 * `asset.bundles.templates`, with `%libname%` the library. Loaded the first time a template of the
 * library is drawn (`useTemplate`) or one of its bitmaps is asked for (`lazyBundleForAsset`).
 * `false` without a request when the config names no url: the client ships none.
 */
export const loadTemplateBundle = (library: string): Promise<boolean> => loadAssetBundle(library);

/**
 * Loads `BACKGROUND_LIBRARIES` once the client is up, so the first open of their windows does not wait
 * for a download. One at a time, to leave the connection to what the player is doing; a window opened
 * before its library's turn loads it itself, and this joins that load. One that fails is passed over:
 * its window asks for it again.
 */
export const loadBackgroundLibraries = async (): Promise<void> => {
    for (const library of BACKGROUND_LIBRARIES) await loadTemplateBundle(library);
};

/**
 * The boot load. A bundle that fails is logged and skipped: a client missing that bundle's art is
 * far easier to diagnose than a blank screen.
 */
export const preloadAssetBundles = async (): Promise<void> => {
    const names = GetConfigValue<string[]>('asset.bundles.preload') ?? DEFAULT_PRELOAD;

    await Promise.all(names.filter(name => assetBundleUrl(name)).map(async (name) => {
        if (!await loadAssetBundle(name)) NitroLogger.error(`Asset bundle failed to load: ${name}`);
    }));
};
