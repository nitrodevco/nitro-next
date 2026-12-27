import { GetAssetManager } from '@nitrodevco/nitro-renderer';
import { noteTemplateId, Template, TemplateContext, TemplateLibrary, TemplatePatch } from '@nitrodevco/nitro-theme';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { dataWindowTemplate, subscribeDataWindows } from '#base/client-modules/templates/dataWindows';
import { patchedTemplate } from '#base/client-modules/templates/patches/patchedTemplate';
import { templatePatchList, useTemplatePatchList } from '#base/client-modules/templates/patches/templatePatchStore';
import { assetOverlaysPending, loadTemplateBundle } from '#base/utils';

/** The library whose shared bitmaps every other library's templates draw. */
const WINDOW_MANAGER = 'habbo-window-manager-com';

/** A template's library is what its id starts with (`habbo-toolbar-com/purse_xml`). */
const libraryOf = (id: string) => id.slice(0, id.indexOf('/'));

/**
 * From the library, or a plugin's window defined as data (`dataWindows.ts`); `undefined` until its
 * bundle is in.
 */
const sourceTemplate = (id: string) => dataWindowTemplate(id) ?? GetAssetManager().getBundleFile<TemplateLibrary>(libraryOf(id), 'templates')?.templates[id];

/**
 * Not in Flash: how far patches moved the root of `id`'s window from where its library has it;
 * `undefined` when unmoved. A window is drawn at its origin and its code places it, so
 * `TemplateWindow` moves a window with no frame of its own (the toolbar, the purse, the friend bar)
 * that far from the code's place.
 */
export const templateRootOffset = (id: string, template: Template): { x: number; y: number } | undefined => {
    const own = sourceTemplate(id)?.elements;
    const root = template.elements[0];

    if ((own?.length !== 1) || (template.elements.length !== 1) || !root) return undefined;

    const x = root.x - own[0].x;
    const y = root.y - own[0].y;

    return (x || y) ? { x, y } : undefined;
};

/** Whether the library's bundle and the window manager's are both in, with their `asset.overlays`. */
const libraryLoaded = (library: string) => !!GetAssetManager().getBundleFile<TemplateLibrary>(library, 'templates') && !!GetAssetManager().getBundleFile<TemplateLibrary>(WINDOW_MANAGER, 'templates') && !assetOverlaysPending(library) && !assetOverlaysPending(WINDOW_MANAGER);

/**
 * Loads the library's bundle with the window manager's, whose bitmaps any template may name. Returns
 * the library once both are in.
 */
const useLoadedLibrary = (library: string) => {
    const [ loaded, setLoaded ] = useState(() => (libraryLoaded(library) ? library : undefined));

    useEffect(() => {
        let cancelled = false;

        void Promise.all([ loadTemplateBundle(library), library === WINDOW_MANAGER ? true : loadTemplateBundle(WINDOW_MANAGER) ]).then(() => {
            if (!cancelled) setLoaded(library);
        });

        return () => {
            cancelled = true;
        };
    }, [ library ]);

    // So a window switched to a library already in draws it at once, not after the effect.
    return loaded === library || libraryLoaded(library);
};

/**
 * A cache read once made (`patchedTemplate`). The template's id is noted, so a part pressed in the
 * preview is named by it.
 */
const readTemplate = (id: string, context: TemplateContext | undefined, list: readonly TemplatePatch[]) => {
    const template = patchedTemplate(id, sourceTemplate(id), context, list);

    if (template) noteTemplateId(template, id);

    return template;
};

/**
 * A Flash window template by id, `<library>/<asset>` (`habbo-toolbar-com/purse_xml`), with the
 * extensions' patches applied for the window's `context`. Its bundle is loaded the first time one of
 * its templates is asked for. `undefined` until it is in, or for good when the config names no
 * `asset.bundles.templates`. A plugin's window defined as data (`<plugin key>/windows/<name>`) is
 * read the same way.
 *
 * Read during render, so a new context or patch is drawn in the same pass; the patched copy is made
 * once per list and context.
 */
export const useTemplate = (id: string, context?: TemplateContext) => {
    const list = useTemplatePatchList();
    // A window defined as data has no library of its own: it draws the window manager's bitmaps.
    const data = useSyncExternalStore(subscribeDataWindows, () => dataWindowTemplate(id));
    const loaded = useLoadedLibrary(data ? WINDOW_MANAGER : libraryOf(id));

    return loaded ? readTemplate(id, context, list) : undefined;
};

/**
 * With the patches added now, once its library is in (a window defined as data at once): what a
 * window duplicated from it starts as. `undefined` for none.
 */
export const readTemplateSource = async (id: string) => {
    if (!dataWindowTemplate(id)) await Promise.all([ loadTemplateBundle(libraryOf(id)), loadTemplateBundle(WINDOW_MANAGER) ]);

    return readTemplate(id, undefined, templatePatchList());
};

/** The library's own object while no patch applies. */
const readLibrary = (library: string, list: readonly TemplatePatch[]) => {
    const source = GetAssetManager().getBundleFile<TemplateLibrary>(library, 'templates');

    if (!source) return source;

    let templates: Record<string, Template> | undefined;

    for (const [ id, template ] of Object.entries(source.templates)) {
        const patched = patchedTemplate(id, template, undefined, list);

        if (patched === template) continue;

        templates ??= { ...source.templates };
        templates[id] = patched!;
    }

    const read = templates ? { ...source, templates } : source;

    // A grid item built from one of them (`from: templates[id]`) is named by its id in the preview.
    for (const [ id, template ] of Object.entries(read.templates)) noteTemplateId(template, id);

    return read;
};

/**
 * Every template of a library by id, for code that builds windows from several of its assets as it
 * goes. `undefined` until the bundles are in.
 */
export const useTemplateLibrary = (library: string) => {
    const list = useTemplatePatchList();
    const loaded = useLoadedLibrary(library);

    // A window compares it by identity, so there is one object per patch list.
    return useMemo(() => (loaded ? readLibrary(library, list)?.templates : undefined), [ loaded, library, list ]);
};
