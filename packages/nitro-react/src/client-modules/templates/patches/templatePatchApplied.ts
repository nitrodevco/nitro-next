/**
 * The `patch.applied` figures: each owner's ops that matched and change what a template's window
 * draws, said to the server's extension inspector once the window has been drawn.
 */
import { isTemplateArrangeOp, isTemplateBindOp, TemplatePatchIneffective, templatePatchMatches, TemplatePatchOp, TemplatePatchReport, TemplatePatchSet } from '@nitrodevco/nitro-theme';

import { deadBindOp, ineffectiveSets, refusedArrangeOps, reports, templateSetsSeen } from '#base/client-modules/templates/patches/templatePatchRecords';
import { getPatches } from '#base/client-modules/templates/patches/templatePatchStore';
import { reportClientExtension } from '#base/commands/client-modules/clientExtensionReports';

/** The `patch.applied` figures waiting for the window to be drawn (`APPLIED_REPORT_DELAY`), by template id. */
const appliedTimers = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * How long `patch.applied` waits after a template is patched: its window is drawn by then, so an op
 * its code's bindings make ineffective is counted as such, not as applied.
 */
const APPLIED_REPORT_DELAY = 1000;

/**
 * Each owner's `patch.applied` figure for `id`, once its window has been drawn (`APPLIED_REPORT_DELAY`).
 * An owner none of whose ops applied is not reported applied: its misses say why.
 */
export const announceApplied = (id: string, report: TemplatePatchReport) => {
    clearTimeout(appliedTimers.get(id));
    appliedTimers.set(id, setTimeout(() => {
        appliedTimers.delete(id);

        for (const { owner, count, applied } of appliedCounts(id, report)) {
            if (applied > 0) reportClientExtension({ owner, kind: 'patch.applied', subject: id, reason: String(applied), message: `${applied} of ${count} op(s) applied.` });
        }
    }, APPLIED_REPORT_DELAY));
};

/** The figures again for every template `template` names, once a bound asset failed after they were said. */
export const reannounceApplied = (template: string) => {
    for (const [ id, report ] of reports) {
        if (templatePatchMatches(template, id)) announceApplied(id, report);
    }
};

/** Whether every field `set` sets is one its window's bindings make ineffective. */
const whollyIneffective = (set: TemplatePatchSet, ineffective: readonly TemplatePatchIneffective[]) => Object.entries(set.set)
    .every(([ property, value ]) => (value === undefined) || ineffective.some(miss => miss.owner === set.owner && miss.element === set.element && miss.property === property));

/** `owner`'s `bind` ops for `id` that change nothing (`deadBindOp`), and its `arrange` ops the client refused. */
const deadBindOps = (id: string, owner: string) => getPatches()
    .filter(patch => patch.owner === owner && Array.isArray(patch.ops) && templatePatchMatches(patch.template, id))
    .flatMap(patch => patch.ops as readonly TemplatePatchOp[])
    .filter(op => (isTemplateBindOp(op) && deadBindOp(op)) || (isTemplateArrangeOp(op) && refusedArrangeOps.has(op))).length;

/** Each owner's ops that matched and change what the window draws: neither unmatched, nor wholly ineffective, nor a dead `bind`. */
export const appliedCounts = (id: string, report: TemplatePatchReport) => {
    const ineffective = ineffectiveSets.get(id)?.ineffective ?? [];
    const sets = templateSetsSeen.get(id) ?? [];

    return Object.entries(report.ops).map(([ owner, count ]) => {
        const unmatched = report.unmatched.filter(miss => miss.owner === owner).length;
        const dead = (ineffective.length ? sets.filter(set => set.owner === owner && whollyIneffective(set, ineffective)).length : 0) + deadBindOps(id, owner);

        return { owner, count, applied: Math.max(0, count - unmatched - dead) };
    });
};
