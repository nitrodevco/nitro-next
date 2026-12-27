/**
 * Not in Flash. Windows a plugin defines as data, with no module: `wwwroot/src/windows/<name>.json`,
 * listed by the hotel in `templates.windows` (`{ "<plugin key>/<name>": "<url>" }`). A file holds:
 * - a template in the shape the template bundles carry, read under the id `<plugin
 *   key>/windows/<name>`, so it is drawn, patched, bound and inspected as any template is;
 * - what its named buttons do;
 * - where players open it from (`entries`).
 *
 * Kept free of React: `commands/client-modules/dataWindowCommands` registers what it reads.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';
import type { Template, TemplateElement } from '@nitrodevco/nitro-theme';

/**
 * `close` closes the window, `link` opens an in-client link, `show` shows the element it names and
 * hides the others that buttons show (tabs).
 */
export interface DataWindowButton {
    close?: boolean;
    link?: string;
    show?: string;
}

/** Where players open the window from: the me menu or the toolbar. */
export interface DataWindowEntry {
    where: 'memenu' | 'toolbar';
    caption?: string;
    /** A path under the plugin's `wwwroot/src`, or a URL. */
    icon?: string;
    tooltip?: string;
}

export interface DataWindow {
    /** `<plugin key>/<name>`: its entry in `templates.windows`; its link is `window/<id>`. */
    id: string;
    owner: string;
    name: string;
    title: string;
    /** The id its template is read under: `<plugin key>/windows/<name>`. */
    templateId: string;
    template: Template;
    buttons: Readonly<Record<string, DataWindowButton>>;
    entries: readonly DataWindowEntry[];
}

const NAME = /^[a-z0-9][a-z0-9_-]{0,63}$/;
/** An image file beside the window's file, not a bundle's bitmap name. */
const RELATIVE_IMAGE = /^(?![a-z][a-z\d+.-]*:|\/|\$\{)[^?#]+\.(?:png|gif|jpe?g|webp)(?:[?#].*)?$/i;

const isObject = (value: unknown): value is Record<string, unknown> => (typeof value === 'object') && (value !== null) && !Array.isArray(value);

const isNumber = (value: unknown): value is number => (typeof value === 'number') && Number.isFinite(value);

const resolve = (value: string, base: string) => (RELATIVE_IMAGE.test(value) ? new URL(value, base).href : value);

/** `vars` and `children` are always there; a relative image is read from the plugin's `wwwroot/src`. */
const readElement = (value: unknown, base: string): TemplateElement | undefined => {
    if (!isObject(value) || (typeof value.tag !== 'string') || !isNumber(value.x) || !isNumber(value.y) || !isNumber(value.width) || !isNumber(value.height)) return undefined;

    const vars = isObject(value.vars) ? { ...value.vars } as TemplateElement['vars'] : {};

    if (typeof vars.asset_uri === 'string') vars.asset_uri = resolve(vars.asset_uri, base);

    const children = Array.isArray(value.children) ? value.children.map(child => readElement(child, base)).filter((child): child is TemplateElement => !!child) : [];

    return { ...value, vars, children } as TemplateElement;
};

/** The window a file holds, or the reason it is none. */
export const readDataWindow = (id: string, file: unknown, base: string): DataWindow | string => {
    const at = id.indexOf('/');
    const owner = id.slice(0, at);
    const name = id.slice(at + 1);

    if ((at <= 0) || !NAME.test(name)) return `"${id}" is no <plugin key>/<name>`;
    if (!isObject(file) || !isObject(file.template)) return 'it has no "template"';

    const template = file.template;

    if (!isNumber(template.width) || !isNumber(template.height) || !Array.isArray(template.elements)) return 'its template has no width, height and elements';

    const elements = template.elements.map(element => readElement(element, base)).filter((element): element is TemplateElement => !!element);

    if (!elements.length) return 'its template has no element to draw';

    const buttons: Record<string, DataWindowButton> = {};

    if (isObject(file.buttons)) {
        for (const [ element, action ] of Object.entries(file.buttons)) {
            if (!isObject(action)) continue;
            if (action.close === true) buttons[element] = { close: true };
            else if (typeof action.link === 'string') buttons[element] = { link: action.link };
            else if (typeof action.show === 'string') buttons[element] = { show: action.show };
        }
    }

    const entries = (Array.isArray(file.entries) ? file.entries : []).filter(isObject).flatMap((entry): DataWindowEntry[] => {
        if ((entry.where === 'memenu') && (typeof entry.caption === 'string') && entry.caption) return [ { where: 'memenu', caption: entry.caption } ];
        if ((entry.where === 'toolbar') && (typeof entry.icon === 'string') && entry.icon) return [ { where: 'toolbar', icon: resolve(entry.icon, base), tooltip: (typeof entry.tooltip === 'string') ? entry.tooltip : undefined } ];

        return [];
    });

    return {
        id,
        owner,
        name,
        title: (typeof file.title === 'string' && file.title) ? file.title : name,
        templateId: `${owner}/windows/${name}`,
        template: { name: (typeof template.name === 'string') ? template.name : name, width: template.width, height: template.height, elements, ...(isObject(template.skins) && { skins: template.skins as Template['skins'] }) },
        buttons,
        entries,
    };
};

let saved: ReadonlyMap<string, DataWindow> = new Map();
let drafts: ReadonlyMap<string, DataWindow> = new Map();
let windows: ReadonlyMap<string, DataWindow> = new Map();
/** By template id. */
let byTemplate: ReadonlyMap<string, DataWindow> = new Map();
const listeners = new Set<() => void>();

const changed = () => {
    windows = new Map([ ...saved, ...drafts ]);
    byTemplate = new Map([ ...windows.values() ].map(window => [ window.templateId, window ]));
    listeners.forEach(listener => listener());
};

export const subscribeDataWindows = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

/** By `<plugin key>/<name>`, the preview's drafts over the saved ones. */
export const getDataWindows = () => windows;

export const dataWindowTemplate = (templateId: string) => byTemplate.get(templateId)?.template;

export const dataWindowOf = (templateId: string) => byTemplate.get(templateId);

/** By entry, with the URL each was read from, so a changed list reads only what changed. */
const files = new Map<string, { url: string; window: DataWindow }>();

/**
 * Takes `{ "<plugin key>/<name>": "<url>" }`, or that object as JSON text. A file that does not load
 * or is no window is logged and adds nothing; the others still load.
 */
export const loadDataWindowFiles = async (value: unknown) => {
    let entries: Record<string, unknown> = {};

    try {
        const parsed = (typeof value === 'string') ? JSON.parse(value) as unknown : value;

        if (isObject(parsed)) entries = parsed;
    } catch {
        NitroLogger.warn('DataWindows', 'templates.windows is not JSON: no windows loaded.');
    }

    const wanted = new Map(Object.entries(entries).filter((entry): entry is [ string, string ] => (typeof entry[1] === 'string') && (entry[1].length > 0)));

    for (const [ id, loaded ] of files) {
        if (wanted.get(id) !== loaded.url) files.delete(id);
    }

    await Promise.all([ ...wanted ].filter(([ id ]) => !files.has(id)).map(async ([ id, url ]) => {
        try {
            const response = await fetch(url);

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            // A relative image is a path under the plugin's `wwwroot/src` (the folder above
            // `windows/`), as a patch file's is.
            const window = readDataWindow(id, await response.json(), new URL('..', new URL(url, globalThis.location?.href)).href);

            if (typeof window === 'string') throw new Error(window);

            files.set(id, { url, window });
        } catch (error) {
            NitroLogger.error('DataWindows', `${id}'s window file ${url} did not load: ${error instanceof Error ? error.message : String(error)}`);
        }
    }));

    saved = new Map([ ...files ].map(([ id, file ]) => [ id, file.window ]));
    changed();
};

/**
 * The base URL of a plugin's files, for a draft's relative images: taken from the files the hotel
 * lists of it (`templates.windows`, else its `templates.patches` file, served at `<its
 * files>/patches/<hash>`). The page's own address for a plugin the hotel lists nothing of.
 */
export const pluginFilesBase = (owner: string, windowsValue: unknown, patchesValue: unknown) => {
    const read = (value: unknown) => {
        try {
            const parsed = (typeof value === 'string') ? JSON.parse(value) as unknown : value;

            return isObject(parsed) ? parsed : {};
        } catch {
            return {};
        }
    };
    const here = globalThis.location?.href;
    const window = Object.entries(read(windowsValue)).find(([ id, url ]) => id.startsWith(`${owner}/`) && (typeof url === 'string') && url.length)?.[1] as string | undefined;
    const patches = read(patchesValue)[owner];

    if (window) return new URL('..', new URL(window, here)).href;
    if ((typeof patches === 'string') && patches.length) return new URL('..', new URL(patches, here)).href;

    return here;
};

/**
 * The preview host's unsaved windows (`{ "<plugin key>/<name>": <window file> }`), each over the
 * saved one of its id until the next draft; null or `{}` removes them. Returns why each rejected one
 * is no window.
 */
export const setDataWindowDrafts = (value: unknown, baseOf: (owner: string) => string): string[] => {
    const problems: string[] = [];
    const next = new Map<string, DataWindow>();

    if (isObject(value)) {
        for (const [ id, file ] of Object.entries(value)) {
            const window = readDataWindow(id, file, baseOf(id.slice(0, Math.max(0, id.indexOf('/')))));

            if (typeof window === 'string') problems.push(`${id}: ${window}`);
            else next.set(id, window);
        }
    }

    if (!next.size && !drafts.size) return problems;

    drafts = next;
    changed();

    return problems;
};
