/**
 * Not in Flash. The template patches, element bindings and `arrange` hooks that extensions add. They
 * come from client modules (`api.templates.patch`) and the `template-patches.json` files named in
 * `templates.patches`. A window drawn or redrawn after a patch is added shows it, and a template is
 * patched once per change of the patches (and per window context where a patch reads it), not per
 * render.
 *
 * Misses, clashes between two owners and unknown fonts are reported to the console and the server's
 * extension inspector. The parts are in `patches/`; this file does the adding.
 */
import { isTemplateArrangeOp, isTemplateBindOp, ownedElementName, TemplateExtensionArrange, TemplatePatch, templatePatchAddedNames, TemplatePatchOp } from '@nitrodevco/nitro-theme';

import { ExtensionArrange, ExtensionBinding, TemplateExtensionBinding } from '#base/client-modules/templates/patches/templatePatchEntries';
import { arrangeOpHook, bindOpBinding } from '#base/client-modules/templates/patches/templatePatchOps';
import { getArranges, getBindings, getPatches, setArranges, setBindings, setPatches, templatePatchesChanged } from '#base/client-modules/templates/patches/templatePatchStore';
import { checkTemplatePatchFontFaces } from '#base/client-modules/templates/templateFontFaces';

/** Ordered by `order`, then owner, then as added, as patches apply, never by when a file or module loaded. */
const sortBindings = <T extends { order: number; owner: string }>(list: readonly T[]) => [ ...list ].sort((a, b) => (a.order - b.order) || (a.owner < b.owner ? -1 : a.owner > b.owner ? 1 : 0));

/**
 * Returns its removal. The patch's `bind` ops (in a list, not a function of the context) add their
 * bindings with it. An element named by its short name is one `added` names (by default this
 * patch's); a relative `asset` is a file beside `base`.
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
 * Gives an element a binding in every window drawn from `template`. `name` is the short name of one
 * `owner` added, or with `override` the name the window's code binds, over whose binding it applies
 * for the fields it sets. With `items` it binds in each clone of a list that has the element (a row
 * the code adds per room), and a function binding is given which clone it is drawing.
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
