/**
 * The preview host's design window as data (`DesignPreviewView`): which window and highlighted key,
 * and each `design` message's draft applied over the hotel's own and put back before the next. The
 * variables the client reads only as it starts (`asset.overlays`, `text.fonts`, the text style and
 * face overrides) are applied again, so new art and fonts show before they are saved. Not a Flash
 * feature.
 */
import { ASSET_OVERLAYS_KEY, setFontFaceOverrides, setTextStyleOverrides, templatePatchMatches } from '@nitrodevco/nitro-theme';

import { pluginFilesBase, setDataWindowDrafts } from '#base/client-modules/templates/dataWindows';
import { previewTemplatePatchFiles } from '#base/client-modules/templates/patches/templatePatchFiles';
import { templatePatchOwnerCounts, templatePatchReport } from '#base/client-modules/templates/patches/templatePatchReports';
import { templatePatchList } from '#base/client-modules/templates/patches/templatePatchStore';
import { parseObject } from '#base/client-modules/templates/templateStyles';
import { systemStore } from '#base/context/system';
import { loadTextFonts, TEXT_FONTS_KEY } from '#base/theme/textFonts';

import { applyDesignOverlays } from './designOverlays';
import { designState } from './designStates';
import type { DesignMessage } from './previewMessages';

/** What the window's patches did, once drawn. */
export interface DesignReport {
    event: 'report';
    template: string;
    base: boolean;
    /** Per owner, the ops its patches gave the window and how many change what it draws. */
    owners: { owner: string; count: number; applied: number }[];
    unmatched: { owner: string; element: string }[];
    ineffective: { owner: string; element: string; property: string }[];
    conflicts: { element: string; property: string; owners: string[] }[];
    errors: { owner: string; message: string }[];
    /** The `${style:name}`s the draft's files name that have no value. */
    missingStyles: string[];
    /**
     * Every template drawn while the window shows: its own, the template windows in it and the parts
     * built inside them (a grid item).
     */
    parts: string[];
}

/**
 * The element a press picked: its template and key, null for one no key reaches. Inside a part built
 * from another template (a catalogue grid item) these are the part's, so a patch made from it
 * changes the part.
 */
export interface DesignSelect {
    event: 'select';
    /** The window shown (the message's `template`). */
    window: string;
    /** The part the element belongs to: a template built or drawn inside the window; null for the window's own. */
    part: string | null;
    /**
     * Inside a list row cloned from one of the window's own elements: that element's key. The key is
     * scoped under it, so a patch changes every row.
     */
    row?: string;
    /** A breadcrumb from the window's root down to the element. */
    path: { template: string; key: string | null; tag: string; name: string | null }[];
    template: string;
    key: string | null;
    tag: string;
    name: string | null;
    style: string | null;
    caption: string | null;
    /** Each `${key}` its caption and variables show, with the text the client shows for it now. */
    texts?: Record<string, string>;
    /** With its patches applied: what a visual editor starts from. */
    element?: DesignElement;
    /** In the page's CSS pixels, for a visual editor's handles. */
    rects?: DesignBox[];
}

/** A box in the page's CSS pixels. */
export interface DesignBox {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** A picked element's own values, as a patch's `set` names them. */
export interface DesignElement {
    x: number;
    y: number;
    width: number;
    height: number;
    color: number | string | null;
    hidden: boolean;
    vars: Record<string, unknown>;
    params: Record<string, unknown>;
}

/**
 * Where the outlined element is drawn, said each time it moves. `scale` is stage pixels (a patch's
 * units) per CSS pixel, so a drag of the page's pixels becomes a patch's.
 */
export interface DesignRects {
    event: 'rect';
    template: string;
    key: string;
    rects: DesignBox[];
    scale: number;
}

/** For an editor's outlines: where a patch names the element and where each drawing of it is. */
export interface DesignBoxedElement {
    template: string;
    key: string;
    tag: string;
    name: string | null;
    tags: string[];
    rects: DesignBox[];
}

/**
 * Every element a key reaches in the window, said each time one moves while an editor asks (`boxes:
 * true`): for multi-select outlines, a marquee, sibling guides, debug rects and names. `scale` as in
 * `DesignRects`.
 */
export interface DesignBoxes {
    event: 'boxes';
    template: string;
    elements: DesignBoxedElement[];
    scale: number;
}

/** What the host says back about the design window. */
export type DesignReply = DesignReport | DesignSelect | DesignRects | DesignBoxes;

type Say = (reply: DesignReply) => void;

/** The window drawn, with the sample rows its lists show. */
export interface DesignShown {
    template: string;
    part?: string;
    frame?: string;
    /** The named state drawn with the game's own view (`DESIGN_STATES`), if the window has states. */
    state?: string;
    items: DesignMessage['items'];
    context: DesignMessage['context'];
    /** Counts each draft that changed a bitmap, a font or a text style: the window is drawn anew for it. */
    art: number;
}

/**
 * When the report is read after a draft: once the window is drawn (ops that change nothing are only
 * known then), and again once a bound bitmap has had time to load.
 */
const REPORT_DELAYS_MS = [ 250, 1500 ];

let shown: DesignShown | undefined;
let art = 0;
/** The text variables the last draft drew with, to know when one changes. */
let drawnText = '';
let highlightKey: string | null = null;
let boxesOn = false;
/** The template the outlined key is in, when it is not the window's own (a window of the room screen). */
let highlightIn: string | undefined;
let say: Say | undefined;
const listeners = new Set<() => void>();

export const subscribeDesign = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

const notify = () => listeners.forEach(listener => listener());

/** The hotel's own value of each variable and text a draft changed, to put back when the next leaves it. */
const ownVariables = new Map<string, unknown>();
const ownTexts = new Map<string, string | undefined>();

/** `value` with `path` set to `to`, the objects on the way copied (a variable may be its object as JSON text). */
const withPath = (value: unknown, path: readonly string[], to: unknown): unknown => {
    if (!path.length) return to;

    const object = { ...parseObject(value) };

    object[path[0]] = withPath(object[path[0]], path.slice(1), to);

    return object;
};

const applyVariables = (variables: DesignMessage['variables']) => {
    const { config, setConfig } = systemStore.getState();
    const next: Record<string, unknown> = { ...config };

    for (const [ key, own ] of ownVariables) next[key] = own;

    ownVariables.clear();

    // The hotel's own is what was put back above, not the config still holding the last draft's.
    for (const { path, value } of variables) {
        if (!ownVariables.has(path[0])) ownVariables.set(path[0], next[path[0]]);

        next[path[0]] = withPath(next[path[0]], path.slice(1), value);
    }

    setConfig(next);
};

const applyTexts = (texts: Record<string, string>) => {
    const { localizations, setLocalization } = systemStore.getState();
    const next: Record<string, string> = {};

    for (const [ key, own ] of ownTexts) next[key] = own ?? key;

    ownTexts.clear();

    for (const [ key, text ] of Object.entries(texts)) {
        if (!ownTexts.has(key)) ownTexts.set(key, (key in next) ? next[key] : localizations[key]);

        next[key] = text;
    }

    if (Object.keys(next).length) setLocalization(next);
};

const report = (message: DesignMessage, missingStyles: string[]) => {
    const id = message.template;
    const read = templatePatchReport(id);
    // The last report can name patches that are gone, so only the owners patching the window now are
    // said.
    const live = new Set(templatePatchList().filter(patch => templatePatchMatches(patch.template, id)).map(patch => patch.owner));
    const now = <T extends { owner: string }>(list: readonly T[] | undefined) => (list ?? []).filter(entry => live.has(entry.owner));

    say?.({
        event: 'report',
        template: id,
        base: message.base,
        owners: now(templatePatchOwnerCounts(id)),
        unmatched: now(read?.unmatched).map(({ owner, element }) => ({ owner, element })),
        ineffective: now(read?.ineffective).map(({ owner, element, property }) => ({ owner, element, property })),
        conflicts: (read?.conflicts ?? []).filter(conflict => conflict.owners.some(owner => live.has(owner))).map(({ element, property, owners }) => ({ element, property, owners })),
        errors: now(read?.errors).map(({ owner, message: text }) => ({ owner, message: text })),
        missingStyles,
        parts: drawnTemplates?.() ?? [],
    });
};

let applying: Promise<void> = Promise.resolve();
let reportTimers: ReturnType<typeof setTimeout>[] = [];

/**
 * Draws the design window with a message's draft; `reply` says what came of it, and later what a
 * press selects. Drafts are applied in the order they came, each over the hotel's own.
 */
export const showDesign = (message: DesignMessage, reply: Say) => {
    say = reply;

    applying = applying.then(async () => {
        const config = systemStore.getState().config;

        applyTexts(message.base ? {} : message.texts);
        applyVariables(message.base ? [] : message.variables);

        if (message.base) {
            // No frame override either: the frames as Habbo draws them.
            const { config: current, setConfig } = systemStore.getState();

            if (!ownVariables.has('frame.overrides')) ownVariables.set('frame.overrides', current['frame.overrides']);

            setConfig({ ...current, 'frame.overrides': {} });
        }

        // What the client read as it started, drawn with the draft's values (Habbo's own: the hotel's).
        const now = systemStore.getState().config;
        const hotelOverlays = ownVariables.has(ASSET_OVERLAYS_KEY) ? ownVariables.get(ASSET_OVERLAYS_KEY) : now[ASSET_OVERLAYS_KEY];
        const text = JSON.stringify([ now[TEXT_FONTS_KEY] ?? null, now['text.styles.overrides'] ?? null, now['text.faces.overrides'] ?? null ]);
        const [ overlaysChanged ] = await Promise.all([ applyDesignOverlays(hotelOverlays, now[ASSET_OVERLAYS_KEY]), loadTextFonts(now[TEXT_FONTS_KEY]) ]);

        if (text !== drawnText) {
            setTextStyleOverrides('hotel', now['text.styles.overrides']);
            setFontFaceOverrides('hotel', now['text.faces.overrides']);
        }

        if (overlaysChanged || (text !== drawnText)) art++;

        drawnText = text;

        // The draft's new windows, before the window is drawn: one of them may be it.
        setDataWindowDrafts(message.base ? {} : message.windows, owner => pluginFilesBase(owner, config['templates.windows'], config['templates.patches']));

        const styles = { ...parseObject(config['templates.styles']), ...message.styles };
        const missing = await previewTemplatePatchFiles(config['templates.patches'], styles, message.base ? null : message.patches);

        shown = { template: message.template, part: message.part, frame: message.frame, state: designState(message.template, message.state)?.id, items: message.items, context: message.context, art };
        notify();

        reportTimers.forEach(timer => clearTimeout(timer));
        reportTimers = REPORT_DELAYS_MS.map(delay => setTimeout(() => report(message, missing), delay));
    }).catch(() => undefined);
};

/**
 * Outlines the element `key` names, in the template `of`, else the window's own. A null `key`
 * outlines nothing.
 */
export const highlightDesign = (key: string | null, of?: string) => {
    highlightKey = key;
    highlightIn = of;
    notify();
};

/** Says every drawn element's boxes as they move (`DesignBoxes`), or stops. */
export const boxDesign = (on: boolean) => {
    boxesOn = on;
    notify();
};

/** Whether an editor asked for every element's boxes. */
export const designBoxesOn = () => boxesOn;

/** The design window drawn now, if any. */
export const designShown = () => shown;

/** The key outlined now, if any. */
export const designHighlight = () => highlightKey;

/** The template the outlined key is in, if not the window's own. */
export const designHighlightIn = () => highlightIn;

/** Sends a press's pick to the panel that drew the window. */
export const sayDesign = (reply: DesignReply) => say?.(reply);

/**
 * Each `${key}` a caption or a variable shows, with the client's text for it (the key itself when it
 * has none).
 */
export const designShownTexts = (values: readonly unknown[]): Record<string, string> => {
    const { localizations } = systemStore.getState();
    const texts: Record<string, string> = {};

    for (const value of values) {
        if (typeof value !== 'string') continue;

        for (const match of value.matchAll(/\$\{([^${}]+)\}/g)) texts[match[1]] = localizations[match[1]] ?? match[1];
    }

    return texts;
};

let drawnTemplates: (() => string[]) | undefined;

/**
 * `DesignPreviewView` sets this while it draws: lists the templates on the page, for the report's
 * `parts`.
 */
export const setDesignTemplatesReader = (read: typeof drawnTemplates) => {
    drawnTemplates = read;
};

let picker: ((clientX: number, clientY: number) => void) | undefined;

/** `DesignPreviewView` sets this while it draws: picks the element at a point of the page. */
export const setDesignPicker = (pick: typeof picker) => {
    picker = pick;
};

/** As a press there would. Needed because the panel's handles cover the window. */
export const pickDesign = (clientX: number, clientY: number) => picker?.(clientX, clientY);
