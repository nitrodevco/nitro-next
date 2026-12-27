/**
 * The client's languages: the default localizations embedded in the `habbo-localization-com`
 * library, and the hotel's other languages (`HabboLocalizationManager`).
 *
 * The library's bundle carries one `default_localizations_<lang>.txt` per language, written by Nitro
 * Studio, and only one is read and parsed at a time: `localization.default.language`'s at boot
 * (English when the bundle has none for it), and another when `:lang <code>` asks. The hotel's texts
 * override every language's, so a swap lays the new language's down and the hotel's texts back over
 * it.
 *
 * The hotel's other languages are localization definitions from the configuration, activated by
 * `:lang <name>`. A definition's url is a gamedata hashes file
 * (`https://www.habbo.fi/gamedata/hashes` in the client's own `localization_configuration`), not a
 * texts file: activating one reads the hashes, then loads `<external_texts url>/<hash>` and lays it
 * over the current texts key by key, so a key the new file lacks keeps its old text.
 * `/gamedata/hashes` is asked for as `/gamedata/hashes2` first, the url as given only when that
 * fails. A later `:lang` leaves an earlier one's files unread, and a definition becomes active only
 * once its texts are in; its furnidata then names the furni.
 *
 * Template windows, which read the store's localizations, show a new language at once. Text a view
 * set from code keeps its old language until set again, as in Flash.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';
import { GetAssetManager } from '@nitrodevco/nitro-renderer';

import { configString, systemStore } from '#base/context/system';
import { loadTemplateBundle, normalizeLocalizationMap, parseLocalizationData } from '#base/utils';

import { refreshLanguageFurnitureNames } from './furnitureDataCommands';

/** The library the default localizations are embedded in, whose bundle carries every language's (`loadTemplateBundle`). */
const LOCALIZATION_LIBRARY = 'habbo-localization-com';

/** Also used when the config names no language. */
const FALLBACK_LANGUAGE = 'en';

const TEXT_DECODER = new TextDecoder();

/** The hotel's texts as they were last loaded, laid back over a language's default localizations when `:lang` swaps them. */
let hotelTexts: Record<string, string> = {};

/** The language whose default localizations are shown; empty before the first are read. */
let activeLanguage = '';

/** `localization.default.language`, else English. */
export const getDefaultLocalizationLanguage = (): string => {
    const value = configString('localization.default.language');

    return value.length ? value.toLowerCase() : FALLBACK_LANGUAGE;
};

export const getActiveLocalizationLanguage = (): string => activeLanguage;

/**
 * Replaces every `${key}` in a text with that key's text; a key there is no text for stays as it is,
 * and an empty key is dropped. Resolves in place, in key order (a reference to a later key reads it
 * unresolved), so `data` must be a map of the caller's own. Only the few values holding a `${` are
 * touched: ~80 of ~54k.
 */
const resolveLocalizationReferences = (data: Record<string, string>): Record<string, string> => {
    const getValue = (key: string) => data[key] ?? `\${${key}}`;

    delete data[''];

    for (const key in data) {
        const value = data[key];

        if ((typeof value === 'string') && value.includes('${')) data[key] = value.replace(/\$\{([^}]+)\}/g, (_, refKey: string) => getValue(refKey));
    }

    return data;
};

/**
 * One language's entry in the library's bundle; undefined when there is none. It is either Flash's
 * text (`default_localizations_<lang>.txt`), parsed here and only for this language, or the
 * workspace's JSON map (`DefaultLocalizations_<lang>.json`), which the bundle reader parses as it
 * loads (every language's at once) and which only has Flash's value rules applied here.
 */
const readDefaultLocalizations = (language: string): Record<string, string> | undefined => {
    const assetManager = GetAssetManager();
    const bytes = assetManager.getBundleBinary(LOCALIZATION_LIBRARY, `default_localizations_${language}.txt`);

    if (bytes) return parseLocalizationData(TEXT_DECODER.decode(bytes));

    const map = assetManager.getBundleFile<Record<string, unknown>>(LOCALIZATION_LIBRARY, `DefaultLocalizations_${language}.json`);

    return map ? normalizeLocalizationMap(map) : undefined;
};

/**
 * The language's default localizations, or with `fallback`, for a language the bundle has none for,
 * English's. Undefined when there is neither, or no bundle.
 */
const loadDefaultEmbedLocalizations = (language: string, fallback: boolean): { language: string; texts: Record<string, string> } | undefined => {
    const texts = readDefaultLocalizations(language);

    if (texts) return { language, texts };

    if (fallback && (language !== FALLBACK_LANGUAGE)) {
        NitroLogger.log(`Could not load default localizations default_localizations_${language} : Trying with default_localizations_${FALLBACK_LANGUAGE}...`);

        return loadDefaultEmbedLocalizations(FALLBACK_LANGUAGE, false);
    }

    NitroLogger.error(`Could not load default_localizations_${language}`);

    return undefined;
};

/**
 * Not Flash's: the texts of the theme the player draws (`text.overrides`, `{ key: text }`, Turbo's
 * merged variable: a theme's texts, without the keys staff changed on the hotel). They lie over the
 * hotel's texts wherever those are laid down, so a language swap or a texts reload keeps them.
 */
const themeTexts = (): Record<string, string> => {
    const value: unknown = systemStore.getState().config['text.overrides'];
    let texts: unknown = value;

    // The object, or the object as JSON text, as every merged variable is read.
    if (typeof value === 'string') {
        try {
            texts = JSON.parse(value) as unknown;
        } catch {
            return {};
        }
    }

    if (!texts || (typeof texts !== 'object') || Array.isArray(texts)) return {};

    return Object.fromEntries(Object.entries(texts).filter((entry): entry is [ string, string ] => typeof entry[1] === 'string'));
};

/**
 * The boot's texts: the default language's from the library's bundle, with the hotel's over them and
 * every `${key}` resolved. With no template bundle url, or a failed bundle, the client starts with
 * the hotel's texts alone.
 */
export const initializeLocalizations = async (externalTexts: Record<string, string>): Promise<void> => {
    hotelTexts = { ...externalTexts, ...themeTexts() };

    const defaults = (await loadTemplateBundle(LOCALIZATION_LIBRARY)) ? loadDefaultEmbedLocalizations(getDefaultLocalizationLanguage(), true) : undefined;

    if (!defaults) NitroLogger.error(`The ${LOCALIZATION_LIBRARY} bundle has no default localizations - only the hotel's texts are shown`);

    activeLanguage = defaults?.language ?? '';

    const { setLocalization, setBootLocalizations } = systemStore.getState();

    setBootLocalizations(hotelTexts);
    setLocalization(resolveLocalizationReferences({ ...defaults?.texts, ...hotelTexts }));
};

/**
 * Not Flash's: reads the hotel's texts again from `url` (live reload), with `text.overrides` over
 * them, and lays them over the texts shown. Only a text that changed is set, its `${key}` references
 * read from the texts shown. Resolves how many changed; 0 when the file did not load.
 */
export const reloadHotelTexts = async (url: string): Promise<number> => {
    try {
        const body = await fetchExternalTexts(url);

        if (!isLocalizationData(body)) return 0;

        // The theme's own texts lie over the hotel's, as they do at boot.
        const next = { ...parseLocalizationData(body), ...themeTexts() };
        const changed: Record<string, string> = {};

        for (const key in next) {
            if (key.length && next[key].length && (next[key] !== hotelTexts[key])) changed[key] = next[key];
        }

        hotelTexts = { ...hotelTexts, ...changed };

        const shown = systemStore.getState().localizations;
        const resolved: Record<string, string> = {};

        for (const [ key, text ] of Object.entries(changed)) resolved[key] = text.includes('${') ? text.replace(/\$\{([^}]+)\}/g, (_, ref: string) => changed[ref] ?? shown[ref] ?? `\${${ref}}`) : text;

        const count = Object.keys(resolved).length;

        if (count) systemStore.getState().setLocalization(resolved);

        return count;
    } catch (err) {
        NitroLogger.error(err);

        return 0;
    }
};

/**
 * Shows the default localizations of `language`, with the hotel's texts over them. False when the
 * bundle has none for it: there is no fallback, so a mistyped `:lang` changes nothing. A key the new
 * language lacks keeps its old text, as in Flash.
 */
export const activateDefaultLocalizations = (language: string): boolean => {
    const code = language.toLowerCase();

    if (code === activeLanguage) return true;

    const defaults = loadDefaultEmbedLocalizations(code, false);

    if (!defaults) return false;

    activeLanguage = defaults.language;

    systemStore.getState().setLocalization(resolveLocalizationReferences({ ...defaults.texts, ...hotelTexts }));

    return true;
};

/** `LocalizationDefinition`: `code` is `<language>_<country>.<encoding>` (`en_US.iso-8859-1`). */
export interface LocalizationDefinition {
    languageCode: string;
    countryCode: string;
    encoding: string;
    name: string;
    url: string;
}

interface GameDataResources {
    urls: Record<string, string>;
    hashes: Record<string, string>;
}

/** The resources the client cannot start without. */
const REQUIRED_GAME_DATA = [ 'external_texts', 'external_variables', 'furnidata', 'productdata' ];

const createLocalizationDefinition = (code: string, name: string, url: string): LocalizationDefinition => {
    const [ languageCode, region = '' ] = code.split('_');
    const [ countryCode, encoding ] = region.split('.');

    return { languageCode, countryCode, encoding, name, url };
};

/**
 * `localization.1`, `localization.2`, ... until one is missing, each registered under the value of
 * `localization.<n>` (the name `:lang` takes) with its `.code`, `.name` and `.url`. A name already
 * registered keeps its first definition (the client's own list has `de` twice; `de` is Germany's).
 */
export const getLocalizationDefinitions = (): Map<string, LocalizationDefinition> => {
    const config = systemStore.getState().config;
    const property = (key: string) => {
        const value = config[key];

        return ((typeof value === 'string') || (typeof value === 'number')) ? String(value) : '';
    };
    const definitions = new Map<string, LocalizationDefinition>();

    for (let index = 1; config[`localization.${index}`] !== undefined; index++) {
        const key = `localization.${index}`;
        const id = property(key);

        if (!definitions.has(id)) definitions.set(id, createLocalizationDefinition(property(`${key}.code`), property(`${key}.name`), property(`${key}.url`)));
    }

    return definitions;
};

/** The `hashes` array of `{ name, url, hash }`; undefined unless all required resources are there. */
const parseGameDataResources = (body: string): GameDataResources | undefined => {
    const resources: GameDataResources = { urls: {}, hashes: {} };
    const entries = (JSON.parse(body) as { hashes?: { name?: string; url?: string; hash?: string }[] }).hashes ?? [];

    for (const { name, url, hash } of entries) {
        if (!name) continue;

        resources.urls[name] = url ?? '';
        resources.hashes[name] = hash ?? '';
    }

    return REQUIRED_GAME_DATA.every(name => resources.urls[name] && resources.hashes[name]) ? resources : undefined;
};

/** An empty file is never accepted. */
const isLocalizationData = (body: string) => (body.length > 0) && (body.indexOf('<!DOCTYPE html') === -1);

/** Asked for a second time when the first ask fails. */
const fetchExternalTexts = async (url: string): Promise<string> => {
    try {
        const response = await fetch(url);

        if (response.ok) return await response.text();
    } catch {
        // Flash also asks again when the first load fails.
    }

    const response = await fetch(url);

    if (!response.ok) throw new Error(`Localization ${url} answered ${response.status}`);

    return await response.text();
};

/** Each definition load's number; only the latest one's files are read. */
let localizationGeneration = 0;

/** The hashes path, which is asked for as `hashes2` first. */
const HASHES_PATH = /\/gamedata\/hashes(?=[?#]|$)/;

/** Undefined when the file does not load, parse or name the required resources. */
const fetchGameDataResources = async (url: string): Promise<GameDataResources | undefined> => {
    try {
        const response = await fetch(url);

        return response.ok ? parseGameDataResources(await response.text()) : undefined;
    } catch {
        return undefined;
    }
};

/**
 * Reads the definition's hashes (`hashes2` first, then the url as given), then the external texts
 * they point at, and lays them over the current texts, unless a later definition load started
 * meanwhile. An empty value leaves the old text, as in Flash. The texts in, they are the active
 * language's own and its furnidata names the furni.
 */
const loadLocalizationFromUrl = async (definition: LocalizationDefinition): Promise<boolean> => {
    const generation = ++localizationGeneration;
    const isCurrent = () => (generation === localizationGeneration);
    const hashesUrl = definition.url;

    if (!hashesUrl) {
        NitroLogger.error('[CoreLocalizationManager] Localization hashes URL was null or empty!');

        return false;
    }

    try {
        const preferredUrl = hashesUrl.replace(HASHES_PATH, '/gamedata/hashes2');
        let resources = await fetchGameDataResources(preferredUrl);

        if (!resources && (preferredUrl !== hashesUrl) && isCurrent()) resources = await fetchGameDataResources(hashesUrl);

        if (!isCurrent()) return false;

        if (!resources) {
            NitroLogger.error(`[CoreLocalizationManager] No valid game data hashes at ${hashesUrl}`);

            return false;
        }

        const body = await fetchExternalTexts(`${resources.urls.external_texts}/${resources.hashes.external_texts}`);

        if (!isCurrent() || !isLocalizationData(body)) return false;

        const localizations = parseLocalizationData(body);

        for (const key in localizations) {
            if (!localizations[key].length) delete localizations[key];
        }

        const shown = { ...localizations, ...themeTexts() };
        const { setLocalization, setLanguageTexts } = systemStore.getState();

        hotelTexts = { ...hotelTexts, ...shown };

        setLocalization(shown);
        setLanguageTexts(definition.languageCode, localizations);
        refreshLanguageFurnitureNames(resources.urls.furnidata ?? '', resources.hashes.furnidata ?? '');

        return true;
    } catch (err) {
        NitroLogger.error(err);

        return false;
    }
};

/**
 * `:lang <name>`: activates that language's default localizations when the bundle has them, and the
 * texts of the hotel definition of that name when the config has one, which arrive after true comes
 * back. False when neither knows the name. Nothing is said in the chat either way.
 */
export const activateLocalizationDefinition = (name: string): boolean => {
    const swapped = !!name && activateDefaultLocalizations(name);
    const definition = getLocalizationDefinitions().get(name);

    if (definition) void loadLocalizationFromUrl(definition);

    return swapped || !!definition;
};
