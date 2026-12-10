/**
 * What a template's patches did, said where an author looks: a console warning and a line in the
 * server's extension inspector (`reportClientExtension`) for an op that missed, clashed, threw or
 * changes nothing, and the report the client's own inspector reads (`templatePatchReport`).
 */
import { ineffectiveTemplateSets, Template, TemplateBindings, TemplateContext, TemplatePatch, TemplatePatchConflict, templatePatchErrorMessage, TemplatePatchIneffective, TemplatePatchReport, WINDOW_CODE_OWNER } from '@nitrodevco/nitro-theme';

import { announceApplied, appliedCounts } from '#base/client-modules/templates/patches/templatePatchApplied';
import { bindingConflicts, codeErrors, ineffectiveSets, itemBindingConflicts, reports, templateSetsSeen } from '#base/client-modules/templates/patches/templatePatchRecords';
import { setsOf } from '#base/client-modules/templates/patches/templatePatchSets';
import { getPatches } from '#base/client-modules/templates/patches/templatePatchStore';
import { reportClientExtension } from '#base/commands/client-modules/clientExtensionReports';

/** Records an error extension code threw for `template`, logged the first time it is seen. */
export const reportCodeError = (template: string, owner: string, error: unknown) => {
    const message = templatePatchErrorMessage(error);
    const errors = codeErrors.get(template) ?? [];

    if (errors.some(entry => entry.owner === owner && entry.message === message)) return;

    codeErrors.set(template, [ ...errors, { template, owner, message } ]);

    const text = `${template}: ${owner}'s code threw and was skipped: ${message}`;

    console.warn(`[TemplatePatches] ${text}`);
    reportClientExtension({ owner, kind: 'module.failed', subject: template, reason: 'template', message: text });
};

/** Says what `id`'s patches did: warnings for what missed or clashed, and each owner's figures to the server. */
export const announceReport = (id: string, report: TemplatePatchReport) => {
    for (const conflict of report.conflicts) {
        const message = `${id}: ${conflict.owners.join(', ')} all set ${conflict.property} of '${conflict.element}'; ${conflict.owners.at(-1)}'s is used.`;

        console.warn(`[TemplatePatches] ${message}`);

        for (const owner of new Set(conflict.owners)) reportClientExtension({ owner, kind: 'patch.conflict', subject: id, reason: `${conflict.element}.${conflict.property}`, message });
    }

    for (const miss of report.unmatched) {
        const message = `${id}: ${miss.owner}'s patch names '${miss.element}', which this template does not have.`;

        console.warn(`[TemplatePatches] ${message} Alt-click the element in the inspector for its key.`);
        reportClientExtension({ owner: miss.owner, kind: 'patch.unmatched', subject: id, reason: miss.element, message });
    }

    for (const error of report.errors) {
        const message = `${id}: ${error.owner}'s patch threw and was skipped: ${error.message}`;

        console.warn(`[TemplatePatches] ${message}`);
        reportClientExtension({ owner: error.owner, kind: 'module.failed', subject: id, reason: 'patch', message });
    }

    announceApplied(id, report);
};

/**
 * Notes, as `id`'s window is drawn, which patch `set` ops its bindings make ineffective
 * (`ineffectiveTemplateSets`), and says so - console and the server's extension inspector, kind
 * `patch.ineffective` - the first time each is seen.
 */
export const noteIneffectiveSets = (id: string, template: Template, context: TemplateContext, windowBindings: TemplateBindings | undefined, list: readonly TemplatePatch[] = getPatches()) => {
    if (!list.length) return;

    const sets = setsOf(list, id, context);

    templateSetsSeen.set(id, sets);

    const ineffective = sets.length ? ineffectiveTemplateSets(id, template, sets, windowBindings) : [];

    if (!ineffective.length && !ineffectiveSets.has(id)) return;

    const keyOf = (miss: TemplatePatchIneffective) => `${miss.owner}:${miss.element}.${miss.property}`;
    const signature = ineffective.map(keyOf).join('|');
    const last = ineffectiveSets.get(id);

    if (last?.signature === signature) return;

    const before = new Set(last?.ineffective.map(keyOf));

    ineffectiveSets.set(id, { signature, ineffective });

    for (const miss of ineffective) {
        if (before.has(keyOf(miss))) continue;

        const position = miss.property === 'position';
        const message = `${id}: ${miss.owner}'s patch sets ${miss.property} of '${miss.element}', which changes nothing: ${position ? 'only a window\'s own frame (\'\') opens at a position' : `the window's code sets ${miss.property} of that element, and that is what it draws. Bind it with override: true instead`}.`;

        console.warn(`[TemplatePatches] ${message}`);
        reportClientExtension({ owner: miss.owner, kind: 'patch.ineffective', subject: id, reason: `${miss.element}.${miss.property}`, message });
    }
};

/** Notes the override conflicts of one render, logging them when they differ from the last render's. */
export const noteBindingConflicts = (id: string, conflicts: TemplatePatchConflict[]) => {
    if (!conflicts.length && !bindingConflicts.has(id)) return;

    const signature = conflicts.map(conflict => `${conflict.element}.${conflict.property}:${conflict.owners.join(',')}`).join('|');

    if (bindingConflicts.get(id)?.signature === signature) return;

    bindingConflicts.set(id, { signature, conflicts });

    for (const conflict of conflicts) {
        const message = `${id}: ${conflict.owners.join(', ')} all bind ${conflict.property} of '${conflict.element}'; ${conflict.owners.at(-1)}'s is used.`;

        console.warn(`[TemplatePatches] ${message}`);

        for (const owner of new Set(conflict.owners)) {
            if (owner !== WINDOW_CODE_OWNER) reportClientExtension({ owner, kind: 'patch.conflict', subject: id, reason: `${conflict.element}.${conflict.property}`, message });
        }
    }
};

export const noteItemBindingConflicts = (id: string, conflicts: TemplatePatchConflict[]) => {
    for (const conflict of conflicts) {
        const signature = `${conflict.element}.${conflict.property}:${conflict.owners.join(',')}`;
        const known = itemBindingConflicts.get(id) ?? new Map<string, TemplatePatchConflict>();

        if (known.has(signature)) continue;

        known.set(signature, conflict);
        itemBindingConflicts.set(id, known);

        const message = `${id}: ${conflict.owners.join(', ')} all bind ${conflict.property} of '${conflict.element}' in each item; ${conflict.owners.at(-1)}'s is used.`;

        console.warn(`[TemplatePatches] ${message}`);

        for (const owner of new Set(conflict.owners)) {
            if (owner !== WINDOW_CODE_OWNER) reportClientExtension({ owner, kind: 'patch.conflict', subject: id, reason: `${conflict.element}.${conflict.property}`, message });
        }
    }
};

/**
 * What a template's last application reported - its patches' conflicts, misses and errors, with
 * the conflicts of override bindings and the errors of extension code in its windows - once it has
 * been drawn.
 */
export const templatePatchReport = (id: string): TemplatePatchReport | undefined => {
    const report = reports.get(id);
    const overrides = [ ...(bindingConflicts.get(id)?.conflicts ?? []), ...(itemBindingConflicts.get(id)?.values() ?? []) ];
    const errors = codeErrors.get(id) ?? [];
    const ineffective = ineffectiveSets.get(id)?.ineffective ?? [];

    if (!report && !overrides.length && !errors.length && !ineffective.length) return undefined;

    return {
        applied: report ? appliedCounts(id, report).reduce((sum, owner) => sum + owner.applied, 0) : 0,
        ops: report?.ops ?? {},
        conflicts: [ ...(report?.conflicts ?? []), ...overrides ],
        unmatched: report?.unmatched ?? [],
        errors: [ ...(report?.errors ?? []), ...errors ],
        ineffective,
    };
};

/** Per owner, the ops its patches gave a template and how many of them change what it draws (`patch.applied`), once drawn. */
export const templatePatchOwnerCounts = (id: string): { owner: string; count: number; applied: number }[] => {
    const report = reports.get(id);

    return report ? appliedCounts(id, report) : [];
};
