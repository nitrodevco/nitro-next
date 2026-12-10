/**
 * The furnidata - Flash's `SessionDataManager` furniture data (`FurnitureDataParser`): the file at
 * `furnituredata.url` parsed into the system store's floor and wall items, whose names go into the
 * texts (`setLocalizationForFurniture`) and whose types go to the renderer's content loader
 * (`processFurnitureData`).
 *
 * It is loaded once at boot (`useFurnitureDataLoader`, which the loading screen waits on) and
 * again whenever the server says it changed: `CatalogPublishedMessage` carries the new file's hash
 * after a publish that moved any item's offers, as `HabboCatalog.onCatalogPublished` hands it to
 * the session's furniture data (`registerFurnitureDataHandlers`).
 *
 * A file already loaded or loading is not asked for again, and when a newer one is asked for while
 * one loads, the newer one wins.
 *
 * Build 136 also names furni in the language `:lang` activates (`SessionDataManager.unk_39afaf`,
 * `unk_dc644d`, `unk_08e88f`): once a hotel definition's texts are in, the furnidata its hashes
 * name is read for its names (`refreshLanguageFurnitureNames`), and those lie over the loaded
 * furnidata's (`setFurnitureNames`).
 */
import { IFurnitureData, NitroLogger } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader } from '@nitrodevco/nitro-renderer';

import { configString, systemStore } from '#base/context/system';
import { FurnitureNames, parseFurnitureNames } from '#base/utils';

const HASH_SEGMENT = /\/(0|[0-9a-f]{40})$/i;

/** The hash a hash-addressed furnidata url ends in (`/gamedata/furnidata_json/<sha1>`, what `/0` redirects to). */
const FILE_HASH = /\/([0-9a-f]{40})(?:[?#].*)?$/i;

/**
 * `furnituredata.url` for the build of this hash: the last segment of a hash-addressed url
 * (`/gamedata/furnidata_json/0` or `/<sha1>`) is replaced, any other url is asked again with the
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
 * The hash of the furnidata file loaded - the published one asked for, else the one the configured
 * url answered from - which build 136 compares a `:lang` language's furnidata hash with
 * (`_newFurniDataHash ?? getGameDataResources().getFurniDataHash()`); empty when the url names none.
 */
let loadedFileHash = '';

/** The parsed items to the texts and the renderer - every item of each kind, as the store now holds them. */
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
 * Loads the furnidata - the configured file, or the build of `hash` - and answers whether it is in
 * (also when it already was). False when there is no `furnituredata.url`, the file failed, or a
 * newer request took over.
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

/** `SessionDataManager.unk_c978e7`: how many languages' names are kept, the least recently used going first. */
const LANGUAGE_NAMES_CACHE_SIZE = 3;

/** `obf_EG`: the names read, by furnidata file, oldest use first. */
const languageNamesCache = new Map<string, FurnitureNames>();

/** `_ownMysteryKeyColor2`: the file being read, which a later language aborts. */
let pendingLanguageNames: { url: string; controller: AbortController } | null = null;

/** `Bbt`: the file read - and abandoned when `signal` aborts - and its names parsed. */
const fetchFurnitureNames = async (url: string, signal: AbortSignal): Promise<FurnitureNames> => {
    const response = await fetch(url, { signal });

    if (!response.ok) throw new Error(`Furnidata ${url} answered ${response.status}`);

    const text = await response.text();

    signal.throwIfAborted();

    return parseFurnitureNames(text);
};

/**
 * `unk_08e88f`: `names` and the language they are in laid over every furnidata entry - by default
 * the active definition's language when there are names, none when there are not. True when that
 * changed any name (`SESSION_DATA_FURNITURE_NAMES_CHANGED`).
 */
const applyLanguageFurnitureNames = (names: FurnitureNames | undefined, language: string | undefined = names ? systemStore.getState().languageCode : undefined) => systemStore.getState().setFurnitureNames(names, language);

/**
 * `SessionDataManager.unk_dc644d`, once a `:lang` definition's texts are in (`LANGUAGE_CHANGED`):
 * the furnidata its hashes name (`furniDataUrl/furniDataHash`) read for its names - unless it is
 * the file loaded, whose names are the language's already (they are then marked as being in it),
 * or the hashes name none (no names). A file read before is taken from the cache; one being read is
 * not asked for again; any other read in progress is abandoned. A file that fails leaves no names.
 * True when names changed at once; a file read later lays its names down when it arrives.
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
