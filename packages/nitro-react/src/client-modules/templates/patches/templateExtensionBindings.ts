/**
 * What extensions give a window drawn from a template, over or under its code's: the bindings of its
 * elements, those of each clone of its lists, and the hooks run after its own `arrange`.
 */
import { chainTemplateArranges, EMPTY_TEMPLATE_CONTEXT, mergeTemplateBindings, mergeTemplateItemBindings, TemplateBinding, TemplateBindings, TemplateContext, templateContextKey, TemplateItemBindings, TemplateItemContext, templatePatchMatches, TemplateWindows } from '@nitrodevco/nitro-theme';
import { useSyncExternalStore } from 'react';

import { itemTemplateIdOf } from '#base/client-modules/templates/patches/patchedTemplate';
import { ExtensionArrange, ExtensionBinding } from '#base/client-modules/templates/patches/templatePatchEntries';
import { noteBindingConflicts, noteItemBindingConflicts, reportCodeError } from '#base/client-modules/templates/patches/templatePatchReports';
import { getArranges, getBindings, subscribeTemplatePatches } from '#base/client-modules/templates/patches/templatePatchStore';

/**
 * The bindings extensions give `id`'s elements - under the window's own, or over them for an
 * override - for the window's `context`, as a value of its inputs: the list is read as a snapshot,
 * so a memoised caller (the React Compiler memoises by what a computation reads) recomputes when a
 * module binds or unbinds.
 */
export const useTemplateExtensionBindings = (id: string, own: TemplateBindings | undefined, context: TemplateContext = EMPTY_TEMPLATE_CONTEXT) => mergeExtensionBindings(id, own, useSyncExternalStore(subscribeTemplatePatches, getBindings), context);

/**
 * The window's `arrange` with the extensions' for `id` run after it, each given the window's model
 * and `context`; one that throws is reported and skipped. The window's own as it is while none is added.
 */
export const useTemplateExtensionArrange = (id: string, own: ((windows: TemplateWindows) => void) | undefined, context: TemplateContext = EMPTY_TEMPLATE_CONTEXT) => combineArranges(id, own, useSyncExternalStore(subscribeTemplatePatches, getArranges), context);

const combineArranges = (id: string, own: ((windows: TemplateWindows) => void) | undefined, all: readonly ExtensionArrange[], context: TemplateContext) => chainTemplateArranges(own, all.filter(entry => templatePatchMatches(entry.template, id)), context, (entry, error) => reportCodeError(id, entry.owner, error));

/** A binding given as a function, as made for one context: kept per entry while its context's values stay. */
const resolvedBindings = new WeakMap<ExtensionBinding, { key: string; binding: TemplateBinding | undefined }>();

const bindingFor = (id: string, entry: ExtensionBinding, context: TemplateContext): TemplateBinding | undefined => {
    if (typeof entry.binding !== 'function') return entry.binding;

    const key = templateContextKey(context);
    const cached = resolvedBindings.get(entry);

    if (cached?.key === key) return cached.binding;

    let binding: TemplateBinding | undefined;

    try {
        binding = entry.binding(context);
    } catch (error) {
        reportCodeError(id, entry.owner, error);
    }

    resolvedBindings.set(entry, { key, binding });

    return binding;
};

const mergeExtensionBindings = (id: string, own: TemplateBindings | undefined, all: readonly ExtensionBinding[], context: TemplateContext): TemplateBindings | undefined => {
    const { bindings: merged, conflicts } = mergeTemplateBindings(id, own, all.filter(entry => templatePatchMatches(entry.template, id) && !entry.items), entry => bindingFor(id, entry, context));

    noteBindingConflicts(id, conflicts);

    return merged;
};

/** An item binding as it is for one clone: called each time the clone is drawn (an item's index changes with its list). */
const itemBindingFor = (id: string, entry: ExtensionBinding, context: TemplateContext, at: TemplateItemContext, itemContext: TemplateContext | undefined): TemplateBinding | undefined => {
    if (typeof entry.binding !== 'function') return entry.binding;

    try {
        return entry.binding(context, at, itemContext);
    } catch (error) {
        reportCodeError(id, entry.owner, error);

        return undefined;
    }
};

const itemBindingsOf = (id: string, all: readonly ExtensionBinding[], context: TemplateContext): TemplateItemBindings | undefined => {
    const entries = all.filter(entry => templatePatchMatches(entry.template, id) && entry.items);
    // The bindings of the other templates a clone may be drawn from, as a window of that template has them.
    const others = all.filter(entry => !templatePatchMatches(entry.template, id) && !entry.items);

    if (!entries.length && !others.length) return undefined;

    return (item, at, prototype) => {
        const itemContext = item.context ? { ...context, ...item.context } : context;
        let merged = item.bindings;

        if (entries.length) {
            const { bindings, conflicts } = mergeTemplateItemBindings(id, prototype, merged, entries, entry => itemBindingFor(id, entry, itemContext, at, item.context));

            if (conflicts.length) noteItemBindingConflicts(id, conflicts);

            merged = bindings;
        }

        const from = itemTemplateIdOf(item.from);
        const fromEntries = from ? others.filter(entry => templatePatchMatches(entry.template, from)) : [];

        if (!from || !fromEntries.length) return merged;

        const { bindings, conflicts } = mergeTemplateItemBindings(from, prototype, merged, fromEntries, entry => itemBindingFor(from, entry, itemContext, at, item.context));

        if (conflicts.length) noteItemBindingConflicts(from, conflicts);

        return bindings;
    };
};

/**
 * What each clone of a list in `id`'s windows is drawn with: the code's item bindings and, over them,
 * the extensions' item bindings (`bind(..., { items: true })`) for the window's `context`;
 * `undefined` - the clones drawn with their own - while none is added for the template.
 */
export const useTemplateExtensionItemBindings = (id: string, context: TemplateContext = EMPTY_TEMPLATE_CONTEXT) => itemBindingsOf(id, useSyncExternalStore(subscribeTemplatePatches, getBindings), context);
