/**
 * Not Flash's: the template patches extensions have added (`@nitrodevco/nitro-theme`'s
 * `applyTemplatePatches`), the bindings they give elements, and the hooks they run after a window's
 * own `arrange`. `useTemplate` reads every template through `patchedTemplate`, so a window drawn after
 * a patch is added - or redrawn because one was - shows it; nothing is rebuilt per render, a template
 * is patched once per change of the patches and, for patches that read it, once per window context.
 *
 * Where the patches come from: client modules (`api.templates.patch`) and plugins' declarative
 * `template-patches.json` files the hotel names in `templates.patches` (`loadTemplatePatchFiles`).
 *
 * What a template's patches did is said where an author looks: a patch naming an element the
 * template lacks, or two owners setting one property, is a console warning, and every owner's
 * applied, unmatched and clashing ops go to the server's extension inspector (`reportClientExtension`), as
 * does a `font_face` the page cannot draw (`templateFontFaces.ts`).
 *
 * The parts are in `patches/`: the lists (`templatePatchStore.ts`), a template as they make it
 * (`patchedTemplate.ts`), what a window is given (`templateExtensionBindings.ts`), the patch files
 * (`templatePatchFiles.ts`) and what is said of them (`templatePatchReports.ts`). This file is what adds.
 */
import { isTemplateArrangeOp, isTemplateBindOp, ownedElementName, TemplateExtensionArrange, TemplatePatch, templatePatchAddedNames, TemplatePatchOp } from '@nitrodevco/nitro-theme';

import { ExtensionArrange, ExtensionBinding, TemplateExtensionBinding } from '#base/client-modules/templates/patches/templatePatchEntries';
import { arrangeOpHook, bindOpBinding } from '#base/client-modules/templates/patches/templatePatchOps';
import { getArranges, getBindings, getPatches, setArranges, setBindings, setPatches, templatePatchesChanged } from '#base/client-modules/templates/patches/templatePatchStore';
import { checkTemplatePatchFontFaces } from '#base/client-modules/templates/templateFontFaces';

/**
 * Bindings in the order they are laid, arranges in the order they run: by `order`, then owner, then as
 * added - as patches apply (`sortTemplatePatches`), never by when a file or module loaded.
 */
const sortBindings = <T extends { order: number; owner: string }>(list: readonly T[]) => [ ...list ].sort((a, b) => (a.order - b.order) || (a.owner < b.owner ? -1 : a.owner > b.owner ? 1 : 0));

/**
 * Adds a patch; the returned function takes it out again. Its `bind` ops (in a list, not a function
 * of the context) add their bindings with it: an element named by its short name is one `added` names
 * (the owned names of what the owner's ops add - by default this patch's), a relative `asset` a file
 * beside `base` (the patch file's url, a module's base).
 */
export const addTemplatePatch = (patch: TemplatePatch, options: { base?: string; added?: ReadonlySet<string> } = {}) => {
    const ops = Array.isArray(patch.ops) ? patch.ops as readonly TemplatePatchOp[] : [];
    const added = options.added ?? templatePatchAddedNames(patch.owner, ops);
    const entries = ops.filter(isTemplateBindOp).map(op => bindOpBinding(patch, op, added, options.base)).filter(entry => entry !== undefined);
    const hooks = ops.filter(isTemplateArrangeOp).map(op => arrangeOpHook(patch, op, added)).filter(entry => entry !== undefined);

    setPatches([ ...getPatches(), patch ]);

    if (entries.length) setBindings(sortBindings([ ...getBindings(), ...entries ]));

    if (hooks.length) setArranges(sortBindings([ ...getArranges(), ...hooks ]));

    templatePatchesChanged();
    checkTemplatePatchFontFaces(patch);

    return () => {
        if (!getPatches().includes(patch)) return;

        setPatches(getPatches().filter(entry => entry !== patch));
        setBindings(getBindings().filter(entry => !entries.includes(entry)));
        setArranges(getArranges().filter(entry => !hooks.includes(entry)));
        templatePatchesChanged();
    };
};

/**
 * Gives an element a binding in every window drawn from `template`: one `owner` added (`name`, its
 * short name), or with `override` one the window's code binds (`name` as the code names it), over
 * the code's binding for the fields it sets. With `items` the element is bound in each clone of a
 * list that has it (a row the code adds per room) rather than in the window, a function binding
 * given which clone it is drawing.
 */
export const addTemplateBinding = (owner: string, template: string, name: string, binding: TemplateExtensionBinding, options: { override?: boolean; items?: boolean } = {}) => {
    const override = options.override === true;
    const entry: ExtensionBinding = { owner, template, element: override ? name : ownedElementName(owner, name), binding, override, items: options.items === true, order: 0 };

    setBindings(sortBindings([ ...getBindings(), entry ]));
    templatePatchesChanged();

    return () => {
        if (!getBindings().includes(entry)) return;

        setBindings(getBindings().filter(item => item !== entry));
        templatePatchesChanged();
    };
};

/** Runs `arrange` after the own `arrange` of every window drawn from `template`. */
export const addTemplateArrange = (owner: string, template: string, arrange: TemplateExtensionArrange) => {
    const entry: ExtensionArrange = { owner, template, arrange, order: 0 };

    setArranges(sortBindings([ ...getArranges(), entry ]));
    templatePatchesChanged();

    return () => {
        if (!getArranges().includes(entry)) return;

        setArranges(getArranges().filter(item => item !== entry));
        templatePatchesChanged();
    };
};
