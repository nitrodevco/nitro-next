/**
 * `asset.overlays`: the hotel variable a theme uses to replace single bitmaps of a library instead
 * of copying it all. `{ "<library>/<asset>": "<url>" }`, the object or its JSON text; Turbo merges
 * each plugin's entries in. nitro-react's `utils/assetOverlays.ts` loads them with each library's
 * bundle. Not in Flash.
 */

/** The variable's key. */
export const ASSET_OVERLAYS_KEY = 'asset.overlays';

/** Theme sheet sprites are named with this, without the library in front (`themeTextureKeys`). */
const THEME_SPRITE_PREFIX = 'theme-';

/**
 * The asset manager's name: a library's own bitmaps carry the library in front
 * (`habbo-room-ui-com-roomtools_gear`), theme sheet sprites do not.
 */
export const overlayTextureName = (library: string, asset: string) => (asset.startsWith(THEME_SPRITE_PREFIX) ? asset : `${library}-${asset}`);

/**
 * By library, then asset. Keys without both and entries with no url are left out (an empty one takes
 * a plugin's overlay away); `undefined` for text that is not JSON.
 */
export const parseAssetOverlays = (value: unknown): Map<string, Map<string, string>> | undefined => {
    const byLibrary = new Map<string, Map<string, string>>();
    let parsed = value;

    if (typeof parsed === 'string') {
        if (!parsed.trim().length) return byLibrary;

        try {
            parsed = JSON.parse(parsed) as unknown;
        } catch {
            return undefined;
        }
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return byLibrary;

    for (const [ key, url ] of Object.entries(parsed as Record<string, unknown>)) {
        const slash = key.indexOf('/');

        if (slash <= 0 || slash === key.length - 1 || typeof url !== 'string' || !url.length) continue;

        const library = key.slice(0, slash);
        let assets = byLibrary.get(library);

        if (!assets) byLibrary.set(library, (assets = new Map()));

        assets.set(key.slice(slash + 1), url);
    }

    return byLibrary;
};
