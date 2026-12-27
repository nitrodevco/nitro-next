/**
 * Changes an extension (a theme, a client module) makes to a window template as data, applied where
 * the client reads the template, not to a copy of the library it ships. Not in Flash. Elements are
 * named as bindings name them (`'name'`, `'panel/name'`, `'#TAG'`, `'@N'`, `''` for the window), so
 * a patch addresses exactly what `findChildByName` reaches.
 *
 * Applying is pure and deterministic: patches run by `order`, then owner, then the order added. When
 * two owners set one property the later wins, as a later stylesheet does, and the report names both.
 * A change whose element is missing (renamed in a new client release) is reported as unmatched
 * rather than guessed at.
 *
 * No runtime imports beyond the template helpers, so a build script or a test can run it under Node.
 */
import { findTemplateChild, resolveTemplateNames, TemplateBinding, TemplateBindings, TemplateWindows } from './templateBindings';
import type { Template, TemplateElement, TemplateParams, TemplateValue } from './templateData';
import type { LayoutWindow } from './templateLayout';
import { isTemplateArrangeOp, TEMPLATE_ARRANGE_FIELDS, TEMPLATE_ARRANGE_WINDOW, TemplateArrangeOp, templateArrangeReads } from './templatePatchArrange';
import { isTemplateBindOp, templateBindElement, TemplateBindOp } from './templatePatchBind';

/** What a patch may change on an element: its layout's own attributes, never its code's behaviour. */
export interface TemplateElementChanges {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    style?: string;
    dynamicStyle?: string;
    caption?: string;
    hidden?: boolean;
    /** `0xAARRGGBB`. */
    color?: number;
    background?: boolean;
    blend?: number;
    /** Merged into the element's `<variables>` by key (`asset_uri`, `text_color`, ...). */
    vars?: Record<string, TemplateValue>;
    /**
     * Layout flags, merged by key as `vars` are (`TemplateParams`). `scale` is how the element
     * follows its parent's resize: `[ 'fixed', 'fixed' ]` stops a widened one stretching.
     */
    params?: Partial<TemplateParams>;
    /**
     * `width_min`, `width_max`, `height_min`, `height_max` in that order, `null` for none. Replaced
     * whole: a window pinned to one width (`[ 578, 578, ... ]`) takes another only with new limits.
     */
    limits?: TemplateElement['limits'];
    /**
     * Only for the window itself (`''`) when it is a frame: where it first opens, in whole pixels
     * from the desktop's top left, as `frame.overrides`' `position` (`utils/frameOverrides.ts`).
     */
    position?: { x: number; y: number };
}

/**
 * An element a patch adds. With `like` it starts as a copy of an existing element (named as an op's
 * `element` is, `'help_button/@0'`), children included, and the given fields replace the copy's
 * (`vars` merged). Without `like` it is built from the fields alone (`tag` then needed), the rest
 * Flash's defaults.
 *
 * `bindAs` gives it a name the window's code fills but the template lacks (the catalogue's
 * `ctlg_txt1`), instead of an owned one, so the code's binding reaches it. A name the template or an
 * earlier patch already has is a conflict, reported, and the element keeps its owned name.
 */
export type TemplateElementInput = Partial<Omit<TemplateElement, 'children' | 'name' | 'tag'>> & ({ name: string; bindAs?: string } | { name?: string; bindAs: string }) & { tag?: string; like?: string; children?: TemplateElementInput[] };

export type TemplateInsertPosition = 'before' | 'after' | 'first' | 'last';

export type TemplatePatchOp =
    | { element: string; set: TemplateElementChanges }
    | { element: string; remove: true }
    | { element: string; insert: TemplateInsertPosition; add: TemplateElementInput }
        /**
         * Moves the element and its children `before` / `after` the element `to` names, or `first` /
         * `last` inside it. It keeps its name, so bindings still apply; its `x` / `y` are now its
         * new parent's.
         */
    | { element: string; move: TemplateInsertPosition; to: string }
        /**
         * Puts a new element (`add`, built as for `insert`) in the element's place, and the element
         * inside it at (0, 0) with its name kept. The new one takes the element's rect unless `add`
         * gives its own. Wrapping in a `frame` makes a separately framed pane
         * (`docs/template-patches.md`). The window itself (`''`) is not wrapped.
         */
    | { element: string; wrap: TemplateElementInput }
        /**
         * As `api.templates.bind`, its values data with placeholders (`templatePatchBind.ts`). It
         * changes no template, and counts as applied when the patched template has the element.
         */
    | TemplateBindOp
        /**
         * As `api.templates.arrange`, run after the window's own `arrange`, its rect data
         * (`templatePatchArrange.ts`). It changes no template, and counts as applied when the
         * patched template has the element and every element its formulas read.
         */
    | TemplateArrangeOp;

/**
 * What a window tells patches about what it shows, such as the infostand's user id
 * (`docs/template-patches.md` lists each window's keys). Flat values only, so two contexts with the
 * same values are the same context.
 */
export type TemplateContext = Readonly<Record<string, string | number | boolean | null | undefined>>;

/**
 * A patch's ops, or a function giving them for a window's context (called once per context, not per
 * render).
 */
export type TemplatePatchOps = readonly TemplatePatchOp[] | ((context: TemplateContext) => readonly TemplatePatchOp[]);

export interface TemplatePatch {
    /** Who made it: a plugin's key. Elements it adds are named `<owner>:<name>`. */
    owner: string;
    /**
     * `<library>/<asset>` (`habbo-friend-list-com/friend_list_xml`), or a pattern where `*` stands
     * for any run of characters (`habbo-catalog-com/layout_*`), to patch a family of templates.
     */
    template: string;
    ops: TemplatePatchOps;
    /** Lower runs first; a theme that others build on takes a low order. Default 0. */
    order?: number;
}

export interface TemplatePatchConflict {
    template: string;
    element: string;
    property: string;
    /** In the order they ran; the last one's value is kept. */
    owners: string[];
}

export interface TemplatePatchUnmatched {
    template: string;
    owner: string;
    element: string;
}

/**
 * An extension's code (a context's ops, a post-layout hook, a binding) that threw and was skipped.
 * The rest still applied.
 */
export interface TemplatePatchError {
    template: string;
    owner: string;
    message: string;
}

export interface TemplatePatchReport {
    applied: number;
    /** How many ops each owner gave this template, function results included. */
    ops: Record<string, number>;
    conflicts: TemplatePatchConflict[];
    unmatched: TemplatePatchUnmatched[];
    errors: TemplatePatchError[];
    /** Ops that matched but change nothing drawn; filled once the window has been drawn. */
    ineffective?: TemplatePatchIneffective[];
}

/**
 * A `set` that matched but changes nothing drawn, because the window's code binds the same field
 * (`property`) and the code's value is drawn. Not counted as applied.
 */
export interface TemplatePatchIneffective {
    template: string;
    owner: string;
    element: string;
    property: string;
}

/** For a window that passes no context. */
export const EMPTY_TEMPLATE_CONTEXT: TemplateContext = Object.freeze({});

const patterns = new Map<string, RegExp>();

/** `template` is the id itself, or a `*` pattern matching the whole id. */
export const templatePatchMatches = (template: string, id: string): boolean => {
    if (template === id) return true;

    if (!template.includes('*')) return false;

    let pattern = patterns.get(template);

    if (!pattern) patterns.set(template, (pattern = new RegExp(`^${template.split('*').map(part => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`)));

    return pattern.test(id);
};

/** True when any of `id`'s patches gives its ops as a function. */
export const templatePatchesUseContext = (patches: readonly TemplatePatch[], id: string) => patches.some(patch => templatePatchMatches(patch.template, id) && typeof patch.ops === 'function');

const contextKeys = new WeakMap<TemplateContext, string>();

/**
 * A context's identity by its values, to key cached patched templates, so a window that builds a new
 * context each render still finds its copy.
 */
export const templateContextKey = (context: TemplateContext): string => {
    let key = contextKeys.get(context);

    if (key === undefined) {
        key = JSON.stringify(Object.keys(context).sort().map(name => [ name, context[name] ?? null ]));
        contextKeys.set(context, key);
    }

    return key;
};

export const templatePatchErrorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** A throwing ops function is reported, not raised. */
const opsOf = (patch: TemplatePatch, context: TemplateContext, errors: TemplatePatchError[]): readonly TemplatePatchOp[] => {
    if (typeof patch.ops !== 'function') return patch.ops;

    try {
        const ops = patch.ops(context);

        return Array.isArray(ops) ? ops : [];
    } catch (error) {
        errors.push({ template: patch.template, owner: patch.owner, message: templatePatchErrorMessage(error) });

        return [];
    }
};

/** Prefixed with the owner, so two owners' names never meet. */
export const ownedElementName = (owner: string, name: string) => `${owner}:${name}`;

/** By `order`, then owner, then as given (the sort is stable). */
export const sortTemplatePatches = <T extends TemplatePatch>(patches: readonly T[]): T[] => [ ...patches ].sort((a, b) => ((a.order ?? 0) - (b.order ?? 0)) || (a.owner < b.owner ? -1 : a.owner > b.owner ? 1 : 0));

/** Named descendants take owned names, so they never meet the template's. */
const ownCopy = (owner: string, element: TemplateElement): TemplateElement => ({
    ...structuredClone(element),
    ...(element.name !== undefined ? { name: ownedElementName(owner, element.name) } : {}),
    children: element.children.map(child => ownCopy(owner, child)),
});

/**
 * Returns `missing` when `like` names an element the template does not have. `claim` takes an
 * input's `bindAs` name, false when it is already taken.
 */
const toElement = (owner: string, input: TemplateElementInput, find: (key: string) => TemplateElement | undefined, claim: (name: string) => boolean): TemplateElement | { missing: string } => {
    const { like, children, vars, bindAs, ...fields } = input;
    let base: TemplateElement | undefined;

    if (like !== undefined) {
        base = find(like);

        if (!base) return { missing: like };
    } else if (!fields.tag) return { missing: '(an added element with neither tag nor like)' };

    const copy = base ? ownCopy(owner, base) : undefined;
    const ownChildren: TemplateElement[] = [];

    for (const child of children ?? []) {
        const element = toElement(owner, child, find, claim);

        if ('missing' in element) return element;
        ownChildren.push(element);
    }

    const element: TemplateElement = {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        ...copy,
        ...fields,
        tag: fields.tag ?? copy!.tag,
        name: (bindAs !== undefined && claim(bindAs)) ? bindAs : ownedElementName(owner, input.name ?? bindAs!),
        vars: { ...copy?.vars, ...vars },
        children: children ? ownChildren : (copy?.children ?? []),
    };

    // With no style of its own it inherits its parent's (`inheritStyles`).
    if (fields.style !== undefined) delete element.styleInherited;
    else if (element.style === undefined) element.styleInherited = true;

    return element;
};

/**
 * An element with no style of its own takes its parent's, the new one if a patch restyled the parent
 * or moved the element (`WindowParser.parseAndConstruct`).
 */
const inheritStyles = (elements: readonly TemplateElement[], parentStyle: string) => {
    for (const element of elements) {
        if (element.styleInherited) element.style = parentStyle;

        inheritStyles(element.children, element.style ?? parentStyle);
    }
};

const findContainer = (list: TemplateElement[], target: TemplateElement): TemplateElement[] | undefined => {
    if (list.includes(target)) return list;

    for (const child of list) {
        const found = findContainer(child.children, target);

        if (found) return found;
    }

    return undefined;
};

const contains = (outer: TemplateElement, inner: TemplateElement): boolean => outer === inner || outer.children.some(child => contains(child, inner));

/** False when `target` is in no list. */
const place = (elements: TemplateElement[], element: TemplateElement, position: TemplateInsertPosition, target: TemplateElement) => {
    const into = (position === 'first' || position === 'last') ? target.children : findContainer(elements, target);

    if (!into) return false;

    const at = position === 'first' ? 0 : position === 'last' ? into.length : into.indexOf(target) + (position === 'after' ? 1 : 0);

    into.splice(at, 0, element);

    return true;
};

/** Names the owner added are looked up by their owned name. */
const elementKey = (owner: string, key: string, owned: ReadonlySet<string>) => key.split('/').map(part => (owned.has(ownedElementName(owner, part)) ? ownedElementName(owner, part) : part)).join('/');

/**
 * Patches for other templates are skipped. The template passed in is never changed: with any op to
 * apply, a copy is changed.
 */
export const applyTemplatePatches = (template: Template, templateId: string, patches: readonly TemplatePatch[], context: TemplateContext = EMPTY_TEMPLATE_CONTEXT): { template: Template; report: TemplatePatchReport } => {
    const report: TemplatePatchReport = { applied: 0, ops: {}, conflicts: [], unmatched: [], errors: [] };
    const own = sortTemplatePatches(patches.filter(patch => templatePatchMatches(patch.template, templateId)))
        .map(patch => ({ owner: patch.owner, ops: opsOf(patch, context, report.errors), ofContext: typeof patch.ops === 'function' }))
        .filter(patch => patch.ops.length);

    for (const patch of own) report.ops[patch.owner] = (report.ops[patch.owner] ?? 0) + patch.ops.length;

    if (!own.length) return { template, report };

    const result = structuredClone(template);
    // Who set each property, to report a second owner.
    const setters = new Map<TemplateElement, Map<string, string[]>>();
    const owned = new Set<string>();
    // Who took each `bindAs` name, to report a conflict.
    const boundAs = new Map<string, string>();
    // Checked once every op has changed the template: they bind it as drawn.
    const binds: { owner: string; op: TemplateBindOp }[] = [];
    // Checked the same way as `binds`: they move the window as drawn.
    const arranges: { owner: string; op: TemplateArrangeOp }[] = [];

    for (const patch of own) {
        // Given back when the op places nothing.
        let claimed: string[] = [];
        const release = () => claimed.forEach(name => boundAs.delete(name));
        const claim = (name: string) => {
            if (!findTemplateChild(result.elements, name) && !boundAs.has(name)) {
                boundAs.set(name, patch.owner);
                claimed.push(name);

                return true;
            }

            report.conflicts.push({ template: templateId, element: name, property: 'bindAs', owners: [ boundAs.get(name) ?? TEMPLATE_OWNER, patch.owner ] });

            return false;
        };

        for (const op of patch.ops) {
            claimed = [];

            if (isTemplateBindOp(op)) {
                // Bind ops must be in the patch's list, not come from a function of the context.
                if (patch.ofContext) report.errors.push({ template: templateId, owner: patch.owner, message: `a bind op of '${op.element}' is given in the patch's list, not by a function of the context: its values read \${ctx.<key>}.` });
                else binds.push({ owner: patch.owner, op });

                continue;
            }

            if (isTemplateArrangeOp(op)) {
                if (patch.ofContext) report.errors.push({ template: templateId, owner: patch.owner, message: `an arrange op of '${op.element}' is given in the patch's list, not by a function of the context: its formulas read \${ctx.<key>}.` });
                else arranges.push({ owner: patch.owner, op });

                continue;
            }

            const key = elementKey(patch.owner, op.element, owned);
            const target = resolveTemplateNames(result.elements, [ key ]).targets.get(key);

            if (!target) {
                report.unmatched.push({ template: templateId, owner: patch.owner, element: op.element });

                continue;
            }

            if ('set' in op) {
                let byProperty = setters.get(target);

                if (!byProperty) setters.set(target, (byProperty = new Map()));

                for (const [ property, value ] of Object.entries(op.set) as [ keyof TemplateElementChanges, unknown ][]) {
                    if (value === undefined) continue;

                    if (property === 'vars') {
                        for (const [ name, varValue ] of Object.entries(value as Record<string, TemplateValue>)) {
                            const owners = byProperty.get(`vars.${name}`) ?? [];

                            byProperty.set(`vars.${name}`, [ ...owners, patch.owner ]);
                            target.vars[name] = varValue;
                        }

                        continue;
                    }

                    // A patch that pins `scale` keeps the layout's `align`.
                    if (property === 'params') {
                        const params: Record<string, unknown> = { ...target.params };

                        for (const [ name, paramValue ] of Object.entries(value as Partial<TemplateParams>)) {
                            if (paramValue === undefined) continue;

                            byProperty.set(`params.${name}`, [ ...(byProperty.get(`params.${name}`) ?? []), patch.owner ]);
                            params[name] = structuredClone(paramValue);
                        }

                        target.params = params;

                        continue;
                    }

                    byProperty.set(property, [ ...(byProperty.get(property) ?? []), patch.owner ]);

                    // A style a patch sets is the element's own: its children take it.
                    if (property === 'style') delete target.styleInherited;

                    // Resizing the window itself (`''`, the one root) resizes the layout as much, or
                    // it would be drawn and hit-tested at the old size.
                    if (target === result.elements[0] && result.elements.length === 1 && (property === 'width' || property === 'height')) result[property] += (value as number) - target[property];

                    (target as unknown as Record<string, unknown>)[property] = value;
                }
            } else if ('remove' in op) {
                const container = findContainer(result.elements, target);

                container?.splice(container.indexOf(target), 1);
            } else if ('wrap' in op) {
                const from = findContainer(result.elements, target);
                const wrapper = toElement(patch.owner, op.wrap, like => resolveTemplateNames(result.elements, [ elementKey(patch.owner, like, owned) ]).targets.get(elementKey(patch.owner, like, owned)), claim);

                if ('missing' in wrapper) {
                    release();
                    report.unmatched.push({ template: templateId, owner: patch.owner, element: wrapper.missing });

                    continue;
                }

                if (!from || (from === result.elements && result.elements.length === 1)) {
                    release();
                    report.unmatched.push({ template: templateId, owner: patch.owner, element: op.element });

                    continue;
                }

                for (const axis of [ 'x', 'y', 'width', 'height' ] as const) {
                    if (op.wrap[axis] === undefined) wrapper[axis] = target[axis];
                }

                from.splice(from.indexOf(target), 1, wrapper);
                wrapper.wraps = true;
                wrapper.children.push(target);
                target.x = 0;
                target.y = 0;

                const own = (added: TemplateElement) => {
                    if (added === target) return;

                    owned.add(added.name ?? '');
                    added.children.forEach(own);
                };

                own(wrapper);
            } else if ('move' in op) {
                const toKey = elementKey(patch.owner, op.to, owned);
                const destination = resolveTemplateNames(result.elements, [ toKey ]).targets.get(toKey);
                const from = findContainer(result.elements, target);

                // Nowhere to go: into itself or its own children, or moving the window's one root.
                if (!destination || contains(target, destination) || !from || (from === result.elements && result.elements.length === 1)) {
                    report.unmatched.push({ template: templateId, owner: patch.owner, element: op.to });

                    continue;
                }

                from.splice(from.indexOf(target), 1);
                place(result.elements, target, op.move, destination);
            } else {
                const element = toElement(patch.owner, op.add, like => resolveTemplateNames(result.elements, [ elementKey(patch.owner, like, owned) ]).targets.get(elementKey(patch.owner, like, owned)), claim);

                if ('missing' in element) {
                    release();
                    report.unmatched.push({ template: templateId, owner: patch.owner, element: element.missing });

                    continue;
                }

                if (!place(result.elements, element, op.insert, target)) {
                    release();
                    report.unmatched.push({ template: templateId, owner: patch.owner, element: op.element });

                    continue;
                }

                const own = (added: TemplateElement) => {
                    owned.add(added.name ?? '');
                    added.children.forEach(own);
                };

                own(element);
            }

            report.applied++;
        }
    }

    for (const { owner, op } of binds) {
        const key = templateBindElement(owner, op, name => owned.has(name));

        if (!resolveTemplateNames(result.elements, [ key ]).targets.has(key)) report.unmatched.push({ template: templateId, owner, element: op.element });
        else report.applied++;
    }

    // Two owners arranging one field is a conflict; the later one's rect is kept.
    const arrangers = new Map<string, Map<string, string[]>>();

    for (const { owner, op } of arranges) {
        const keyOf = (element: string) => templateBindElement(owner, { element, override: true }, name => owned.has(name));
        const has = (element: string) => (element === '') || (element === TEMPLATE_ARRANGE_WINDOW) || resolveTemplateNames(result.elements, [ keyOf(element) ]).targets.has(keyOf(element));
        const missing = [ op.element, ...templateArrangeReads(op) ].find(element => !has(element));

        if (missing !== undefined) {
            report.unmatched.push({ template: templateId, owner, element: missing });

            continue;
        }

        report.applied++;

        const key = (op.element === TEMPLATE_ARRANGE_WINDOW) ? '' : keyOf(op.element);
        const byField = arrangers.get(key) ?? new Map<string, string[]>();

        arrangers.set(key, byField);

        for (const field of TEMPLATE_ARRANGE_FIELDS) {
            if (op.arrange?.[field] !== undefined) byField.set(field, [ ...(byField.get(field) ?? []), owner ]);
        }
    }

    for (const [ element, byField ] of arrangers) {
        for (const [ field, owners ] of byField) {
            if (new Set(owners).size > 1) report.conflicts.push({ template: templateId, element, property: `arrange.${field}`, owners });
        }
    }

    for (const [ element, byProperty ] of setters) {
        for (const [ property, owners ] of byProperty) {
            if (new Set(owners).size > 1) report.conflicts.push({ template: templateId, element: element.name ?? '', property, owners });
        }
    }

    // The roots' parent style is 0.
    inheritStyles(result.elements, '0');

    return { template: result, report };
};

/** The window's own code, as an owner in a binding conflict. */
export const WINDOW_CODE_OWNER = '(window)';

/** The template's element, as an owner in a `bindAs` conflict. */
export const TEMPLATE_OWNER = '(template)';

/** A binding an extension gives the elements of a template's windows (`api.templates.bind`). */
export interface TemplateBindingEntry {
    owner: string;
    /** The owned name, `<owner>:<name>`; with `override`, the name as the window's code has it. */
    element: string;
    /** Laid over the window's own binding of the element, for the fields it sets. */
    override: boolean;
}

/**
 * The window's `own` bindings, plus extensions' for elements they added, with extensions' overrides
 * laid over field by field. An override replacing the code's value is intended; two extensions
 * overriding one field is a conflict, its owners in order (`WINDOW_CODE_OWNER` first if the code
 * sets it too). `resolve` gives an entry's binding for this window, `undefined` if it threw. With no
 * entries, `own` is returned as is.
 */
export const mergeTemplateBindings = <T extends TemplateBindingEntry>(templateId: string, own: TemplateBindings | undefined, entries: readonly T[], resolve: (entry: T) => TemplateBinding | undefined): { bindings: TemplateBindings | undefined; conflicts: TemplatePatchConflict[] } => {
    if (!entries.length) return { bindings: own, conflicts: [] };

    const added: TemplateBindings = {};

    for (const entry of entries) {
        if (entry.override) continue;

        const binding = resolve(entry);

        if (binding) added[entry.element] = { ...added[entry.element], ...binding };
    }

    const merged: TemplateBindings = { ...added, ...own };
    const setters = new Map<string, Map<string, string[]>>();

    for (const entry of entries) {
        if (!entry.override) continue;

        const binding = resolve(entry);

        if (!binding) continue;

        const base = merged[entry.element];

        for (const field of Object.keys(binding) as (keyof TemplateBinding)[]) {
            if (binding[field] === undefined) continue;

            const byField = setters.get(entry.element) ?? new Map<string, string[]>();

            byField.set(field, [ ...(byField.get(field) ?? ((base?.[field] !== undefined) ? [ WINDOW_CODE_OWNER ] : [])), entry.owner ]);
            setters.set(entry.element, byField);
        }

        merged[entry.element] = { ...base, ...binding };
    }

    const conflicts: TemplatePatchConflict[] = [];

    for (const [ element, byField ] of setters) {
        for (const [ field, owners ] of byField) {
            if (owners.filter(owner => owner !== WINDOW_CODE_OWNER).length > 1) conflicts.push({ template: templateId, element, property: `binding.${field}`, owners });
        }
    }

    return { bindings: merged, conflicts };
};

/** Cached per prototype, which every clone of a list shares. */
const prototypeKeys = new WeakMap<TemplateElement, Map<string, boolean>>();

const prototypeHas = (prototype: TemplateElement, key: string) => {
    let byKey = prototypeKeys.get(prototype);

    if (!byKey) prototypeKeys.set(prototype, (byKey = new Map()));

    let has = byKey.get(key);

    if (has === undefined) byKey.set(key, (has = resolveTemplateNames([ prototype ], [ key ]).targets.has(key)));

    return has;
};

/**
 * As `mergeTemplateBindings`, for one clone of a list (a `TemplateItem`). Only `entries` naming an
 * element in the clone's `prototype` are used, so another list's rows' bindings are not a miss here.
 */
export const mergeTemplateItemBindings = <T extends TemplateBindingEntry>(templateId: string, prototype: TemplateElement, own: TemplateBindings | undefined, entries: readonly T[], resolve: (entry: T) => TemplateBinding | undefined) => mergeTemplateBindings(templateId, own, entries.filter(entry => prototypeHas(prototype, entry.element)), resolve);

/**
 * The pane a `wrap` put `window` in (past a frame's content area), or `undefined` if it is not
 * wrapped. Code that places a part from its parent's size (the catalogue right-aligns its page)
 * checks this first.
 */
export const templateWrapperOf = (window: LayoutWindow): LayoutWindow | undefined => {
    let parent = window.parent;

    while (parent && !parent.element) parent = parent.parent;

    return parent?.element?.wraps ? parent : undefined;
};

/** What an extension runs after a window's own `arrange`: the window's model, and its context. */
export type TemplateExtensionArrange = (windows: TemplateWindows, context: TemplateContext) => void;

/**
 * The window's `arrange`, then the extensions' `hooks` in order. A hook that throws goes to
 * `onError` and the others still run. With no hooks, `own` is returned.
 */
export const chainTemplateArranges = <T extends { owner: string; arrange: TemplateExtensionArrange }>(own: ((windows: TemplateWindows) => void) | undefined, hooks: readonly T[], context: TemplateContext, onError: (hook: T, error: unknown) => void): ((windows: TemplateWindows) => void) | undefined => {
    if (!hooks.length) return own;

    return (windows: TemplateWindows) => {
        own?.(windows);

        for (const hook of hooks) {
            try {
                hook.arrange(windows, context);
            } catch (error) {
                onError(hook, error);
            }
        }
    };
};
