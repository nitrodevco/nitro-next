/**
 * What the client has noted of the template patches while drawing, so each is said once and dead ops
 * are not counted as applied.
 */
import { TemplateArrangeOp, TemplateBindOp, TemplatePatchConflict, TemplatePatchError, TemplatePatchIneffective, TemplatePatchReport, TemplatePatchSet, WINDOW_CODE_OWNER } from '@nitrodevco/nitro-theme';

/** By template id, for the inspector; logged when it changes. */
export const reports = new Map<string, TemplatePatchReport>();
/** Override binding conflicts by template id, with the signature they were logged at. */
export const bindingConflicts = new Map<string, { signature: string; conflicts: TemplatePatchConflict[] }>();
/**
 * By template id, then by element, field and owners: every clone of a list clashes alike, so only
 * one is kept and logged.
 */
export const itemBindingConflicts = new Map<string, Map<string, TemplatePatchConflict>>();
/** Errors extension code threw, by template id, each logged once. */
export const codeErrors = new Map<string, TemplatePatchError[]>();
/**
 * `set` ops that matched but change nothing drawn, by template id, with the signature they were
 * logged at.
 */
export const ineffectiveSets = new Map<string, { signature: string; ineffective: TemplatePatchIneffective[] }>();
/** The `set` ops last drawn, by template id. */
export const templateSetsSeen = new Map<string, readonly TemplatePatchSet[]>();

/** `bind` ops no client binds: they change nothing, so they are not counted as applied. */
export const refusedBindOps = new WeakSet<TemplateBindOp>();
/** The asset addresses each `bind` op has drawn, and those that did not load. */
export const bindAssets = new WeakMap<TemplateBindOp, { drawn: Set<string>; failed: Set<string> }>();

/** Refused, or every asset it drew failed to load. */
export const deadBindOp = (op: TemplateBindOp) => {
    if (refusedBindOps.has(op)) return true;

    const assets = bindAssets.get(op);

    return !!assets && (assets.drawn.size > 0) && (assets.failed.size === assets.drawn.size);
};

/** `arrange` ops no client runs: they change nothing, so they are not counted as applied. */
export const refusedArrangeOps = new WeakSet<TemplateArrangeOp>();

/** Drops what was noted of owners that have nothing added any more. */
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
