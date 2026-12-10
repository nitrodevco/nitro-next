/**
 * The declarative patch files (`template-patches.json`) a hotel names in `templates.patches`, and the
 * preview host's drafts of them: each file's patches are added under its plugin's key.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';
import { templatePatchAddedNames, TemplatePatchOp } from '@nitrodevco/nitro-theme';

import { patchFileBase } from '#base/client-modules/templates/patchFileBase';
import { addTemplatePatch } from '#base/client-modules/templates/templatePatches';
import { parseObject, resolveStyles } from '#base/client-modules/templates/templateStyles';

interface TemplatePatchFile {
    patches?: { template: string; ops: TemplatePatchOp[]; order?: number }[];
    /** Where its owner's files are, read against the file's own address: what a relative `asset` is read beside (Turbo names `../`, its plugin's `wwwroot/src/`). */
    base?: string;
}

/** The patch files loaded per owner, so a changed `templates.patches` loads only what changed. */
const filePatches = new Map<string, { url: string; dispose: () => void }>();

/**
 * Loads the declarative patch files a hotel names in `templates.patches` (`{ "<plugin key>": "<url>" }`,
 * or that object as JSON text): each file's patches are added under its key, the owner, a relative
 * asset read from the `base` the file names (`patchFileBase`). A file that does not load or is not
 * a patch file is logged and adds nothing; the others still apply. Theme
 * style values (`templates.styles`, `{ "<plugin key>:<name>": value }`) fill the `${style:name}`
 * the files name. A file at a new address replaces its owner's last once it is in, so a window drawn
 * meanwhile keeps the last; `again` reads every file again (live reload, the style values changed).
 */
export const loadTemplatePatchFiles = async (value: unknown, styleValues?: unknown, { again = false }: { again?: boolean } = {}) => {
    const styles = parseObject(styleValues);

    let entries: Record<string, unknown> = {};

    try {
        const parsed = (typeof value === 'string') ? JSON.parse(value) as unknown : value;

        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) entries = parsed as Record<string, unknown>;
    } catch {
        NitroLogger.warn('TemplatePatches', 'templates.patches is not JSON: no patch files loaded.');
    }

    const wanted = new Map(Object.entries(entries).filter((entry): entry is [ string, string ] => typeof entry[1] === 'string' && entry[1].length > 0));

    for (const [ owner, loaded ] of filePatches) {
        if (wanted.has(owner)) continue;

        loaded.dispose();
        filePatches.delete(owner);
    }

    await Promise.all([ ...wanted ].filter(([ owner, url ]) => again || (filePatches.get(owner)?.url !== url)).map(async ([ owner, url ]) => {
        try {
            const response = await fetch(url);

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const missing = new Set<string>();
            const file = resolveStyles(await response.json(), styles, owner, missing) as TemplatePatchFile;

            if (!Array.isArray(file.patches)) throw new Error('no "patches" list');

            if (missing.size > 0) NitroLogger.warn('TemplatePatches', `${owner}'s patch file names styles the hotel has no value of: ${[ ...missing ].join(', ')}.`);

            // A `bind` op names what any of the file's patches adds by its short name, and reads a relative asset from the file's base.
            const base = patchFileBase(file, url, window.location.href);
            const added = templatePatchAddedNames(owner, file.patches.flatMap(patch => (Array.isArray(patch.ops) ? patch.ops : [])));
            const disposers = file.patches.map(patch => addTemplatePatch({ owner, template: patch.template, ops: patch.ops ?? [], order: patch.order }, { base, added }));

            filePatches.get(owner)?.dispose();
            filePatches.set(owner, { url, dispose: () => disposers.forEach(dispose => dispose()) });
        } catch (error) {
            NitroLogger.error('TemplatePatches', `${owner}'s patch file ${url} did not load: ${error instanceof Error ? error.message : String(error)}`);
        }
    }));
};

/** The preview host's draft patches, and the styles the files were last resolved with. */
let previewDisposers: (() => void)[] = [];
let previewStyles: string | undefined;

/**
 * The preview host's draft (`previewHost`): the hotel's patch files (`value`, as `templates.patches`)
 * with `drafts` - a patch file per owner, as a panel editor holds it unsaved - standing in for those
 * owners' files, resolved with `styleValues` (`templates.styles` with the draft's values). `drafts`
 * null is Habbo's own: no patch file at all. Gives the styles a draft names that have no value.
 */
export const previewTemplatePatchFiles = async (value: unknown, styleValues: unknown, drafts: Readonly<Record<string, unknown>> | null): Promise<string[]> => {
    const styles = parseObject(styleValues);
    const stylesKey = JSON.stringify(styles);
    const files = parseObject(value);
    const missing = new Set<string>();

    previewDisposers.forEach(dispose => dispose());
    previewDisposers = [];

    // A file resolved with other style values is read again with these.
    if (!drafts || (stylesKey !== previewStyles)) await loadTemplatePatchFiles({});

    previewStyles = stylesKey;

    if (!drafts) return [];

    await loadTemplatePatchFiles(Object.fromEntries(Object.entries(files).filter(([ owner ]) => !(owner in drafts))), styles);

    for (const [ owner, draft ] of Object.entries(drafts)) {
        const file = resolveStyles(draft, styles, owner, missing) as TemplatePatchFile;

        if (!Array.isArray(file?.patches)) continue;

        const url = files[owner];
        // The draft names where its owner's files are (`base`), for its pictures: the entry's file is not beside them, and a theme the hotel gives no one yet has none.
        const own = (draft as { base?: unknown } | null)?.base;
        const base = new URL((typeof own === 'string') && own.length ? own : (typeof url === 'string') && url.length ? url : '.', window.location.href).href;
        const list = file.patches.filter(patch => patch && (typeof patch.template === 'string'));
        const added = templatePatchAddedNames(owner, list.flatMap(patch => (Array.isArray(patch.ops) ? patch.ops : [])));

        previewDisposers.push(...list.map(patch => addTemplatePatch({ owner, template: patch.template, ops: Array.isArray(patch.ops) ? patch.ops : [], order: patch.order }, { base, added })));
    }

    return [ ...missing ];
};
