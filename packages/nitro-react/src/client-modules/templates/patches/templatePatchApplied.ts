/**
 * The `patch.applied` figures sent to the server's extension inspector: each owner's ops that
 * matched and changed what a template's window draws.
 */
import { isTemplateArrangeOp, isTemplateBindOp, TemplatePatchIneffective, templatePatchMatches, TemplatePatchOp, TemplatePatchReport, TemplatePatchSet } from '@nitrodevco/nitro-theme';

import { deadBindOp, ineffectiveSets, refusedArrangeOps, reports, templateSetsSeen } from '#base/client-modules/templates/patches/templatePatchRecords';
import { getPatches } from '#base/client-modules/templates/patches/templatePatchStore';
import { reportClientExtension } from '#base/commands/client-modules/clientExtensionReports';

/** By template id. */
const appliedTimers = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * In milliseconds. The window is drawn by then, so an op that its bindings make ineffective is not
 * counted as applied.
 */
const APPLIED_REPORT_DELAY = 1000;

/** An owner none of whose ops applied is not reported: its misses say why. */
export const announceApplied = (id: string, report: TemplatePatchReport) => {
    clearTimeout(appliedTimers.get(id));
    appliedTimers.set(id, setTimeout(() => {
        appliedTimers.delete(id);

        for (const { owner, count, applied } of appliedCounts(id, report)) {
            if (applied > 0) reportClientExtension({ owner, kind: 'patch.applied', subject: id, reason: String(applied), message: `${applied} of ${count} op(s) applied.` });
        }
    }, APPLIED_REPORT_DELAY));
};

/** Sends the figures again when a bound asset fails after they were sent. */
export const reannounceApplied = (template: string) => {
    for (const [ id, report ] of reports) {
        if (templatePatchMatches(template, id)) announceApplied(id, report);
    }
};

const whollyIneffective = (set: TemplatePatchSet, ineffective: readonly TemplatePatchIneffective[]) => Object.entries(set.set)
    .every(([ property, value ]) => (value === undefined) || ineffective.some(miss => miss.owner === set.owner && miss.element === set.element && miss.property === property));

/** Also the `arrange` ops the client refused. */
const deadBindOps = (id: string, owner: string) => getPatches()
    .filter(patch => patch.owner === owner && Array.isArray(patch.ops) && templatePatchMatches(patch.template, id))
    .flatMap(patch => patch.ops as readonly TemplatePatchOp[])
    .filter(op => (isTemplateBindOp(op) && deadBindOp(op)) || (isTemplateArrangeOp(op) && refusedArrangeOps.has(op))).length;

/** Leaves out unmatched ops, wholly ineffective ones and dead `bind`s. */
export const appliedCounts = (id: string, report: TemplatePatchReport) => {
    const ineffective = ineffectiveSets.get(id)?.ineffective ?? [];
    const sets = templateSetsSeen.get(id) ?? [];

    return Object.entries(report.ops).map(([ owner, count ]) => {
        const unmatched = report.unmatched.filter(miss => miss.owner === owner).length;
        const dead = (ineffective.length ? sets.filter(set => set.owner === owner && whollyIneffective(set, ineffective)).length : 0) + deadBindOps(id, owner);

        return { owner, count, applied: Math.max(0, count - unmatched - dead) };
    });
};
