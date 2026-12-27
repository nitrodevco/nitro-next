/** Templates as the added patches make them, and the look they give a window's root frame. */
import { applyTemplatePatches, EMPTY_TEMPLATE_CONTEXT, FrameOverride, rootFrameOverride, Template, TemplateContext, templateContextKey, TemplateItem, TemplatePatch, templatePatchesUseContext, TemplatePatchReport } from '@nitrodevco/nitro-theme';

import { reports } from '#base/client-modules/templates/patches/templatePatchRecords';
import { announceReport } from '#base/client-modules/templates/patches/templatePatchReports';
import { setsOf } from '#base/client-modules/templates/patches/templatePatchSets';
import { getPatches } from '#base/client-modules/templates/patches/templatePatchStore';

/** Patched copies kept per template, for the contexts last drawn (a user shown, say). */
const CONTEXTS_KEPT = 16;

/** By source template, with the patch list they were made from and then by context key (`''` for any). */
const patched = new WeakMap<Template, { patches: readonly TemplatePatch[]; byContext: Map<string, Template> }>();
/**
 * Kept for patched copies too: a clone drawn from another template (a catalogue widget's view in its
 * page, a grid item) gets the bindings extensions give that template.
 */
const templateIds = new WeakMap<Template, string>();

/** The id of the template a list item is drawn from, when it is a whole template the client has read. */
export const itemTemplateIdOf = (from: TemplateItem['from']) => ((typeof from === 'object' && !('tag' in from)) ? templateIds.get(from) : undefined);

const sameReport = (a: TemplatePatchReport | undefined, b: TemplatePatchReport) => !!a && JSON.stringify(a) === JSON.stringify(b);

/**
 * The `style`, `color` and `position` of the root `set` ops, which apply over the code's look and
 * `frame.overrides`; `undefined` for none.
 */
export const templateRootLook = (id: string, context: TemplateContext = EMPTY_TEMPLATE_CONTEXT, list: readonly TemplatePatch[] = getPatches()): FrameOverride | undefined => (list.length ? rootFrameOverride(setsOf(list, id, context)) : undefined);

/**
 * The source itself while no patch applies to it. Made once per patch list, and per context only
 * when a patch reads it, so it is never copied per render.
 */
export const patchedTemplate = (id: string, source: Template | undefined, context: TemplateContext = EMPTY_TEMPLATE_CONTEXT, list: readonly TemplatePatch[] = getPatches()): Template | undefined => {
    if (source && !templateIds.has(source)) templateIds.set(source, id);

    if (!source || !list.length) return source;

    let entry = patched.get(source);

    if (entry?.patches !== list) patched.set(source, (entry = { patches: list, byContext: new Map() }));

    const key = templatePatchesUseContext(list, id) ? templateContextKey(context) : '';
    const cached = entry.byContext.get(key);

    if (cached) return cached;

    const { template, report } = applyTemplatePatches(source, id, list, context);

    if (!sameReport(reports.get(id), report)) {
        reports.set(id, report);
        announceReport(id, report);
    }

    if (entry.byContext.size >= CONTEXTS_KEPT) entry.byContext.delete(entry.byContext.keys().next().value);

    entry.byContext.set(key, template);
    templateIds.set(template, id);

    return template;
};
