/**
 * The `set` ops a patch list gives a template or frame id, and the look they give a frame of Nitro's own.
 */
import { EMPTY_TEMPLATE_CONTEXT, FrameOverride, rootFrameOverride, TemplateContext, templateContextKey, TemplatePatch, templatePatchesUseContext, TemplatePatchSet, templatePatchSets } from '@nitrodevco/nitro-theme';

/** The set ops of a patch list for a template or frame id, made once per list, id and (for patches that read it) context. */
const setsCache = new WeakMap<readonly TemplatePatch[], Map<string, readonly TemplatePatchSet[]>>();

export const setsOf = (list: readonly TemplatePatch[], id: string, context: TemplateContext = EMPTY_TEMPLATE_CONTEXT): readonly TemplatePatchSet[] => {
    let byKey = setsCache.get(list);

    if (!byKey) setsCache.set(list, (byKey = new Map()));

    const key = templatePatchesUseContext(list, id) ? `${id}\n${templateContextKey(context)}` : id;
    let sets = byKey.get(key);

    if (!sets) byKey.set(key, (sets = templatePatchSets(list, id, context)));

    return sets;
};

/** What patches naming a frame of Nitro's own by its id give it; a template id (`<library>/<asset>`) is no frame's. */
export const frameLookOf = (list: readonly TemplatePatch[], frameId: string): FrameOverride | undefined => (frameId.includes('/') ? undefined : rootFrameOverride(setsOf(list, frameId)));
