/**
 * The furnidata (`FurnitureDataParser`): the file at `furnituredata.url` parsed into the system
 * store's floor and wall items, whose names go into the texts and whose types go to the renderer's
 * content loader.
 *
 * It is loaded once at boot (the loading screen waits on it) and again whenever the server says it
 * changed: `CatalogPublishedMessage` carries the new file's hash after a publish that moved any
 * item's offers. A file already loaded or loading is not asked for again, and a newer one asked for
 * while one loads wins.
 *
 * Furni are also named in the language `:lang` activates: the names in the furnidata that language's
 * hashes name lie over the loaded furnidata's.
 */
import { IFurnitureData, NitroLogger } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader } from '@nitrodevco/nitro-renderer';

import { configString, systemStore } from '#base/context/system';
import { FurnitureNames, parseFurnitureNames } from '#base/utils';

const HASH_SEGMENT = /\/(0|[0-9a-f]{40})$/i;

/** The hash a hash-addressed furnidata url ends in (`/gamedata/furnidata_json/<sha1>`, what `/0` redirects to). */
const FILE_HASH = /\/([0-9a-f]{40})(?:[?#].*)?$/i;

/**
 * The url for the file of this hash: the last segment of a hash-addressed url
 * (`/gamedata/furnidata_json/0` or `/<sha1>`) is replaced; any other url is asked again with the
 * hash as a query, so a cached copy is not taken for the new one.
 */
export const furnitureDataUrlForHash = (url: string, hash: string): string => {
    const [ path, query ] = url.split('?', 2);

    if (HASH_SEGMENT.test(path)) return path.replace(HASH_SEGMENT, `/${encodeURIComponent(hash)}`) + (query ? `?${query}` : '');

    return `${url}${query === undefined ? '?' : '&'}hash=${encodeURIComponent(hash)}`;
};

/** The file each request names: the configured one at boot (`''`), else a published hash. */
let loading: string | null = null;
let loaded: string | null = null;

/**
 * The hash of the loaded furnidata file (the published one asked for, else the one the configured
 * url answered from), which a `:lang` language's furnidata hash is compared with. Empty when the url
 * names none.
 */
let loadedFileHash = '';

/** Every item of each kind, as the store now holds them, to the texts and the renderer. */
const processFurnitureData = () => {
    const { floorItems, wallItems, setLocalizationForFurniture } = systemStore.getState();
    const kinds = [ Object.values(floorItems), Object.values(wallItems) ] as IFurnitureData[][];

    // One texts update for both kinds: each update copies the whole texts map (~54k keys + the names).
    setLocalizationForFurniture(kinds.flat());

    for (const items of kinds) {
        if (!items.length) continue;

        GetRoomContentLoader().processFurnitureData(items);
    }
};

/**
 * Loads the configured file, or the build of `hash`, and answers whether it is in (also when it
 * already was). False when there is no `furnituredata.url`, the file failed, or a newer request took
 * over.
 */
export const loadFurnitureData = async (hash: string = ''): Promise<boolean> => {
    const url = configString('furnituredata.url');

    if (!url.length) return false;
    if (hash === loaded) return true;
    if (hash === loading) return false;

    loading = hash;

    try {
        const response = await fetch(hash.length ? furnitureDataUrlForHash(url, hash) : url);

        if (response.status !== 200) throw new Error(`Furnidata ${hash || url} answered ${response.status}`);

        const data = await response.json();

        // A newer file was asked for while this one loaded: that one wins.
        if (loading !== hash) return false;

        const { parseFloorItems, parseWallItems } = systemStore.getState();

        parseFloorItems(data.roomitemtypes.furnitype);
        parseWallItems(data.wallitemtypes.furnitype);
        processFurnitureData();
        loaded = hash;
        loadedFileHash = hash || (FILE_HASH.exec(response.url)?.[1] ?? '');

        return true;
    } catch (e) {
        NitroLogger.error(e);

        return false;
    } finally {
        if (loading === hash) loading = null;
    }
};

/** How many languages' names are kept, the least recently used going first. */
const LANGUAGE_NAMES_CACHE_SIZE = 3;

/** The names read, by furnidata file, oldest use first. */
const languageNamesCache = new Map<string, FurnitureNames>();

/** The file being read, which a later language aborts. */
let pendingLanguageNames: { url: string; controller: AbortController } | null = null;

const fetchFurnitureNames = async (url: string, signal: AbortSignal): Promise<FurnitureNames> => {
    const response = await fetch(url, { signal });

    if (!response.ok) throw new Error(`Furnidata ${url} answered ${response.status}`);

    const text = await response.text();

    signal.throwIfAborted();

    return parseFurnitureNames(text);
};

/**
 * Lays `names` and their language over every furnidata entry; the language defaults to the active
 * definition's when there are names, none when there are not. True when that changed any name.
 */
const applyLanguageFurnitureNames = (names: FurnitureNames | undefined, language: string | undefined = names ? systemStore.getState().languageCode : undefined) => systemStore.getState().setFurnitureNames(names, language);

/**
 * Reads the furnidata a `:lang` definition's hashes name for its names, once its texts are in. The
 * loaded file's names are already in the language (they are marked so), and hashes that name none
 * give no names. A file read before is taken from the cache; one being read is not asked for again;
 * any other read in progress is abandoned. A file that fails leaves no names. True when names
 * changed at once; a file read later lays its names down when it arrives.
 */
export const refreshLanguageFurnitureNames = (furniDataUrl: string, furniDataHash: string): boolean => {
    const languageCode = systemStore.getState().languageCode;
    const url = (furniDataUrl && furniDataHash && (furniDataHash !== loadedFileHash)) ? `${furniDataUrl}/${furniDataHash}` : null;

    if ((url !== null) && (url === pendingLanguageNames?.url)) return false;

    pendingLanguageNames?.controller.abort();
    pendingLanguageNames = null;

    if (url === null) return applyLanguageFurnitureNames(undefined, (furniDataHash && (furniDataHash === loadedFileHash)) ? languageCode : undefined);

    const cached = languageNamesCache.get(url);

    if (cached) {
        languageNamesCache.delete(url);
        languageNamesCache.set(url, cached);

        return applyLanguageFurnitureNames(cached);
    }

    const request = { url, controller: new AbortController() };

    pendingLanguageNames = request;

    fetchFurnitureNames(url, request.controller.signal).then(
        (names) => {
            if (pendingLanguageNames !== request) return;

            pendingLanguageNames = null;
            languageNamesCache.set(url, names);

            if (languageNamesCache.size > LANGUAGE_NAMES_CACHE_SIZE) languageNamesCache.delete(languageNamesCache.keys().next().value as string);

            applyLanguageFurnitureNames(names);
        },
        (err: unknown) => {
            if (pendingLanguageNames !== request) return;

            pendingLanguageNames = null;
            NitroLogger.error(err);
            applyLanguageFurnitureNames(undefined);
        },
    );

    return false;
};
