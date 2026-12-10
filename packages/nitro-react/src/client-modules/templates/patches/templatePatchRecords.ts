/**
 * What the client has noted of the template patches while drawing: each template's last report, the
 * clashes, errors and ineffective ops already said, and the `bind` and `arrange` ops that change nothing.
 * `templatePatchReports.ts` and `templatePatchApplied.ts` say them; the lists themselves are `templatePatchStore.ts`'s.
 */
import { TemplateArrangeOp, TemplateBindOp, TemplatePatchConflict, TemplatePatchError, TemplatePatchIneffective, TemplatePatchReport, TemplatePatchSet, WINDOW_CODE_OWNER } from '@nitrodevco/nitro-theme';

/** The last report per template id, for the inspector; logged when it changes. */
export const reports = new Map<string, TemplatePatchReport>();
/** The last conflicts of override bindings per template id, by the signature they were logged at. */
export const bindingConflicts = new Map<string, { signature: string; conflicts: TemplatePatchConflict[] }>();
/**
 * The override conflicts of item bindings per template id, by what clashed: every clone of a list
 * clashes alike (each row's colour), so one is kept, and logged, per element, field and owners.
 */
export const itemBindingConflicts = new Map<string, Map<string, TemplatePatchConflict>>();
/** The errors extension code threw per template id (bindings of a context, arranges), each logged once. */
export const codeErrors = new Map<string, TemplatePatchError[]>();
/** The `set` ops that matched but change nothing their window draws, per template id, by the signature they were logged at. */
export const ineffectiveSets = new Map<string, { signature: string; ineffective: TemplatePatchIneffective[] }>();
/** The `set` ops last drawn per template id, for `appliedCounts`. */
export const templateSetsSeen = new Map<string, readonly TemplatePatchSet[]>();

/** The `bind` ops no client binds (`templateBindProblems`): they change nothing, so are not counted as applied. */
export const refusedBindOps = new WeakSet<TemplateBindOp>();
/** Per `bind` op, the asset addresses its binding has drawn, and those that did not load. */
export const bindAssets = new WeakMap<TemplateBindOp, { drawn: Set<string>; failed: Set<string> }>();

/** Whether `op` changes nothing its windows draw: refused, or every asset it drew failed to load. */
export const deadBindOp = (op: TemplateBindOp) => {
    if (refusedBindOps.has(op)) return true;

    const assets = bindAssets.get(op);

    return !!assets && (assets.drawn.size > 0) && (assets.failed.size === assets.drawn.size);
};

/** The `arrange` ops no client runs (`templateArrangeProblems`): they change nothing, so are not counted as applied. */
export const refusedArrangeOps = new WeakSet<TemplateArrangeOp>();

/** Drops what was noted of owners with nothing added any more: an owner's errors go with the last of what it added. */
export const forgetTemplatePatchOwners = (owners: ReadonlySet<string>) => {
    for (const [ id, errors ] of codeErrors) {
        const kept = errors.filter(error => owners.has(error.owner));

        if (kept.length) codeErrors.set(id, kept);
        else codeErrors.delete(id);
    }

    for (const [ id, conflicts ] of itemBindingConflicts) {
        for (const [ signature, conflict ] of conflicts) {
            if (!conflict.owners.every(owner => owner === WINDOW_CODE_OWNER || owners.has(owner))) conflicts.delete(signature);
        }

        if (!conflicts.size) itemBindingConflicts.delete(id);
    }

    for (const [ id, entry ] of ineffectiveSets) {
        const kept = entry.ineffective.filter(miss => owners.has(miss.owner));

        if (kept.length) ineffectiveSets.set(id, { ...entry, ineffective: kept });
        else ineffectiveSets.delete(id);
    }
};
