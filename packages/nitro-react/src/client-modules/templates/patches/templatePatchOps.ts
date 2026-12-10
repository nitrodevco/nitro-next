/**
 * A patch's `bind` and `arrange` ops as the binding and the hook they add (`addTemplatePatch`), with
 * what they could not do said once: an op the client refuses, a placeholder with no value, an asset
 * that did not load.
 */
import { loadTexture, resolveTemplateBind, runTemplateArrange, TemplateArrangeOp, templateArrangeProblems, templateBindElement, TemplateBindOp, templateBindProblems, TemplateContext, TemplateExtensionArrange, TemplateItemContext, TemplatePatch } from '@nitrodevco/nitro-theme';

import { reannounceApplied } from '#base/client-modules/templates/patches/templatePatchApplied';
import { ExtensionArrange, ExtensionBinding } from '#base/client-modules/templates/patches/templatePatchEntries';
import { bindAssets, refusedArrangeOps, refusedBindOps } from '#base/client-modules/templates/patches/templatePatchRecords';
import { reportClientExtension } from '#base/commands/client-modules/clientExtensionReports';
import { translate } from '#base/context/system';

/** The placeholders a `bind` op's values named that had no value, per template, owner and placeholder: each said once. */
const bindMisses = new Set<string>();

/**
 * Loads the asset a `bind` op's binding drew, once per address: one that does not load (a 404, a
 * bundle asset no bundle has) draws nothing, so it is said - console and the server's extension
 * inspector, kind `patch.ineffective` with the address - and the op is not counted as applied while
 * nothing it drew loaded. A `${key}` left in it is the window's to fill (a hotel variable): not loaded here.
 */
const noteBindAsset = (patch: TemplatePatch, op: TemplateBindOp, url: string) => {
    let assets = bindAssets.get(op);

    if (!assets) bindAssets.set(op, (assets = { drawn: new Set(), failed: new Set() }));

    if (!url || url.includes('${') || assets.drawn.has(url)) return;

    const seen = assets;

    seen.drawn.add(url);

    void loadTexture(url).then((texture) => {
        if (texture) return;

        seen.failed.add(url);

        const message = `${patch.template}: ${patch.owner}'s bind of '${op.element}' draws ${url}, which did not load, so the element draws nothing there.`;

        console.warn(`[TemplatePatches] ${message}`);
        reportClientExtension({ owner: patch.owner, kind: 'patch.ineffective', subject: patch.template, reason: `${op.element}:${url}`, message });
        reannounceApplied(patch.template);
    });
};

/** Says once that a `bind` op's placeholder (or field) had nothing to fill it for a window drawn. */
const noteBindMiss = (template: string, owner: string, element: string, what: string) => {
    const key = JSON.stringify([ template, owner, element, what ]);

    if (bindMisses.has(key)) return;

    bindMisses.add(key);

    const message = `${template}: ${owner}'s bind of '${element}' names ${what}, which has no value of its type here; the field is left to the window.`;

    console.warn(`[TemplatePatches] ${message}`);
    reportClientExtension({ owner, kind: 'patch.unmatched', subject: template, reason: `${element}:${what}`, message });
};

/**
 * A patch's `bind` op as the binding it adds: its values filled for the window (and row) drawn, a
 * relative `asset` read from beside `base`. One `templateBindProblems` refuses adds nothing and is
 * reported.
 */
export const bindOpBinding = (patch: TemplatePatch, op: TemplateBindOp, added: ReadonlySet<string>, base: string | undefined): ExtensionBinding | undefined => {
    const problems = templateBindProblems(op);

    if (problems.length) {
        const message = `${patch.template}: ${patch.owner}'s bind of '${op.element}' is skipped, so it changes nothing: ${problems.join(' ')}`;

        refusedBindOps.add(op);
        console.warn(`[TemplatePatches] ${message}`);
        reportClientExtension({ owner: patch.owner, kind: 'patch.ineffective', subject: patch.template, reason: `${op.element}:bind`, message });

        return undefined;
    }

    const binding = (context: TemplateContext, item?: TemplateItemContext, itemContext?: TemplateContext) => {
        const bound = resolveTemplateBind(
            op.bind,
            { context, item, itemContext, text: key => translate(key, key), base },
            what => noteBindMiss(patch.template, patch.owner, op.element, what),
        );

        if (typeof bound.asset === 'string') noteBindAsset(patch, op, bound.asset);

        return bound;
    };

    return { owner: patch.owner, template: patch.template, element: templateBindElement(patch.owner, op, name => added.has(name)), binding, override: op.override === true, items: op.items === true, order: patch.order ?? 0 };
};

/** Says once that an `arrange` op's formula (or field) read nothing for a window drawn. */
const noteArrangeMiss = (template: string, owner: string, element: string, what: string) => {
    const key = JSON.stringify([ template, owner, element, 'arrange', what ]);

    if (bindMisses.has(key)) return;

    bindMisses.add(key);

    const message = `${template}: ${owner}'s arrange of '${element}' reads ${what}, which gives no number here; the field is left as the window laid it out.`;

    console.warn(`[TemplatePatches] ${message}`);
    reportClientExtension({ owner, kind: 'patch.unmatched', subject: template, reason: `${element}:arrange:${what}`, message });
};

/**
 * A patch's `arrange` op as the hook it adds after the window's own `arrange`. One
 * `templateArrangeProblems` refuses adds nothing and is reported.
 */
export const arrangeOpHook = (patch: TemplatePatch, op: TemplateArrangeOp, added: ReadonlySet<string>): ExtensionArrange | undefined => {
    const problems = templateArrangeProblems(op);

    if (problems.length) {
        refusedArrangeOps.add(op);

        const message = `${patch.template}: ${patch.owner}'s arrange of '${op.element}' is skipped, so it changes nothing: ${problems.join(' ')}`;

        console.warn(`[TemplatePatches] ${message}`);
        reportClientExtension({ owner: patch.owner, kind: 'patch.ineffective', subject: patch.template, reason: `${op.element}:arrange`, message });

        return undefined;
    }

    const arrange: TemplateExtensionArrange = (windows, context) => {
        runTemplateArrange(patch.owner, op, windows, context, name => added.has(name), what => noteArrangeMiss(patch.template, patch.owner, op.element, what));
    };

    return { owner: patch.owner, template: patch.template, arrange, order: patch.order ?? 0 };
};
