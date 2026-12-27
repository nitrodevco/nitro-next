/**
 * A patch's `bind` op: `api.templates.bind` written as data, so a theme with no code
 * (`template-patches.json`, an admin panel patch) can give an element a value per window or list
 * row. Not in Flash.
 *
 * Values may hold placeholders, filled each time the binding is drawn:
 * - `${ctx.<key>}`: the window's context (for a row, the row's own over it);
 * - `${item.<key>}`: with `items`, the row's `key`, `index`, `list` or a key of its context;
 * - `${text.<key>}`: the text of that key;
 * - `${style:<name>}`: a theme style property, filled as the patch file is read. A value that is one
 *   placeholder keeps its type (a colour stays a number); one inside text is written into it. A
 *   relative `asset` is a file in the owning plugin's `wwwroot`, beside the patch.
 *
 * No runtime imports beyond the template helpers, so a test runs it under Node.
 */
import type { TemplateBinding, TemplateItemContext } from './templateBindings';
import type { TemplateContext } from './templatePatch';
import { ownedElementName } from './templatePatch';

/** With the type each takes. */
export const TEMPLATE_BIND_FIELDS = {
    caption: 'string',
    htmlText: 'string',
    tooltip: 'string',
    asset: 'string',
    helpPage: 'string',
    visible: 'boolean',
    background: 'boolean',
    greyscale: 'boolean',
    disabled: 'boolean',
    selected: 'boolean',
    italic: 'boolean',
    underline: 'boolean',
    crop: 'boolean',
    color: 'number',
    backgroundColor: 'number',
    etchingColor: 'number',
    alpha: 'number',
    blend: 'number',
    rotation: 'number',
} as const satisfies Partial<Record<keyof TemplateBinding, 'string' | 'number' | 'boolean'>>;

export type TemplateBindField = keyof typeof TEMPLATE_BIND_FIELDS;

/** Each a value of its type or text with placeholders. */
export type TemplateBindValues = Partial<Record<TemplateBindField, string | number | boolean>>;

/**
 * As `api.templates.bind(template, element, binding, { items, override })`: without `override`, an
 * element its owner added (named as in its other ops); with it, one the window's code binds, named
 * as the code names it.
 */
export interface TemplateBindOp {
    element: string;
    bind: TemplateBindValues;
    items?: boolean;
    override?: boolean;
}

export const isTemplateBindOp = (op: object): op is TemplateBindOp => 'bind' in op;

const PLACEHOLDER = /\$\{([^}]*)\}/g;
const WHOLE_PLACEHOLDER = /^\$\{([^}]*)\}$/;
const ROOTED = /^(ctx|item|text)\.(.+)$/;
const STYLE = /^style:[A-Za-z0-9._:-]+$/;
/** Not relative: a scheme, a path from the host's root, or a hotel variable the window fills. */
const NOT_RELATIVE = /^(?:[a-z][a-z\d+.-]*:|\/|\$\{)/i;

/**
 * Parts naming elements `owner` added take their owned names. Without `override` the element itself
 * always does, as a module's `bind` names only what it added.
 */
export const templateBindElement = (owner: string, op: Pick<TemplateBindOp, 'element' | 'override'>, isOwned: (ownedName: string) => boolean) => {
    const parts = op.element.split('/');

    return parts.map((part, index) => (((op.override !== true) && (index === parts.length - 1)) || isOwned(ownedElementName(owner, part)) ? ownedElementName(owner, part) : part)).join('/');
};

interface AddedInput { name?: string; bindAs?: string; children?: AddedInput[] }

/** Includes their children; a `bind` op names these by the short name. */
export const templatePatchAddedNames = (owner: string, ops: readonly object[]): Set<string> => {
    const names = new Set<string>();
    const add = (input: AddedInput | undefined) => {
        if (!input || typeof input !== 'object') return;

        const name = input.name ?? input.bindAs;

        if (typeof name === 'string') names.add(ownedElementName(owner, name));

        if (Array.isArray(input.children)) input.children.forEach(add);
    };

    for (const op of ops) {
        if ('add' in op) add(op.add as AddedInput);
        else if ('wrap' in op) add(op.wrap as AddedInput);
    }

    return names;
};

/** One sentence each; empty when the op is valid. */
export const templateBindProblems = (op: TemplateBindOp): string[] => {
    const problems: string[] = [];

    if ((op.items !== undefined) && (typeof op.items !== 'boolean')) problems.push('"items" is true or false.');

    if ((op.override !== undefined) && (typeof op.override !== 'boolean')) problems.push('"override" is true or false.');

    if (op.element === '' && op.override !== true) problems.push('The window itself (\'\') is the code\'s: bind it with "override": true.');

    if (!op.bind || typeof op.bind !== 'object' || Array.isArray(op.bind) || !Object.keys(op.bind).length) {
        problems.push(`"bind" is an object of binding fields (${Object.keys(TEMPLATE_BIND_FIELDS).join(', ')}).`);

        return problems;
    }

    for (const [ field, value ] of Object.entries(op.bind)) {
        const type = TEMPLATE_BIND_FIELDS[field as TemplateBindField] as string | undefined;

        if (!type) {
            problems.push(`bind has ${field}, which is no binding field (${Object.keys(TEMPLATE_BIND_FIELDS).join(', ')}).`);

            continue;
        }

        if (typeof value === 'string') {
            for (const [ , name ] of value.matchAll(PLACEHOLDER)) {
                const rooted = ROOTED.exec(name);

                // Nesting does not work: in `${text.icon.${item.index}}` the outer is read as
                // written, naming a text no hotel has (`icon.${item.index`), and the inner is never
                // filled.
                if (name.includes('${')) problems.push(`bind's ${field} puts a placeholder inside another (${value}): placeholders are filled once and do not nest, so it names no key. Bind each row's own value (\${item.<key>}) or one whole key.`);
                else if (!rooted && !STYLE.test(name)) problems.push(`bind's ${field} names \${${name}}: a placeholder is \${ctx.<key>}, \${item.<key>}, \${text.<key>} or \${style:<name>}.`);
                else if (rooted?.[1] === 'item' && op.items !== true) problems.push(`bind's ${field} names \${${name}}, which a row has: give the op "items": true.`);
            }

            // A value of another type is written as text, filled or not.
            if (type !== 'string' && !WHOLE_PLACEHOLDER.test(value) && !value.includes('${') && coerce(value, type) === undefined) problems.push(`bind's ${field} is ${type === 'number' ? 'a number (a colour 0xAARRGGBB, as 4285229153)' : 'true or false'}.`);

            continue;
        }

        if (typeof value !== type) problems.push(`bind's ${field} is ${type === 'number' ? 'a number (a colour 0xAARRGGBB, as 4285229153)' : type === 'boolean' ? 'true or false' : 'text'}.`);
    }

    return problems;
};

export interface TemplateBindScope {
    /** With a row's own context laid over it. */
    context: TemplateContext;
    /** For an `items` binding. */
    item?: TemplateItemContext;
    /** The row's own context. */
    itemContext?: TemplateContext;
    /** A text by its key. */
    text: (key: string) => string;
    /** What a relative `asset` is resolved against: the patch file's url (or a module's base). */
    base?: string;
}

const coerce = (value: unknown, type: string): string | number | boolean | undefined => {
    if (typeof value === type) return value as string | number | boolean;

    if (type === 'string') return (typeof value === 'number' || typeof value === 'boolean') ? String(value) : undefined;

    if (type === 'boolean') return (value === 'true') ? true : (value === 'false') ? false : undefined;

    if (typeof value !== 'string' || !value.trim()) return undefined;

    const number = Number(value);

    return Number.isFinite(number) ? number : undefined;
};

/** As is when `base` has no folder (a `data:` url). */
const beside = (path: string, base: string) => {
    try {
        return new URL(path, base).href;
    } catch {
        return path;
    }
};

const lookup = (name: string, scope: TemplateBindScope): string | number | boolean | undefined => {
    const rooted = ROOTED.exec(name);

    if (!rooted) return undefined;

    const [ , root, key ] = rooted;

    if (root === 'text') return scope.text(key);

    if (root === 'ctx') return scope.context[key] ?? undefined;

    if (!scope.item) return undefined;

    if (key === 'key' || key === 'index' || key === 'list') return scope.item[key];

    return scope.itemContext?.[key] ?? undefined;
};

/**
 * A field whose placeholder has no value, or whose value is not of its type, is left out (the
 * window's own is drawn) and passed to `miss`.
 */
export const resolveTemplateBind = (values: TemplateBindValues, scope: TemplateBindScope, miss: (what: string) => void): TemplateBinding => {
    const binding: Record<string, unknown> = {};

    for (const [ field, value ] of Object.entries(values)) {
        const type = TEMPLATE_BIND_FIELDS[field as TemplateBindField] as string | undefined;

        if (!type || value === undefined) continue;

        let resolved: unknown = value;

        if (typeof value === 'string') {
            const whole = WHOLE_PLACEHOLDER.exec(value);
            let missing: string | undefined;

            if (whole) {
                resolved = lookup(whole[1], scope);

                if (resolved === undefined) missing = `\${${whole[1]}}`;
            } else {
                resolved = value.replace(PLACEHOLDER, (token, name: string) => {
                    const found = lookup(name, scope);

                    if (found === undefined) missing ??= token;

                    return (found === undefined) ? token : String(found);
                });
            }

            if (missing !== undefined) {
                miss(missing);

                continue;
            }
        }

        const typed = coerce(resolved, type);

        if (typed === undefined) {
            miss(field);

            continue;
        }

        binding[field] = (field === 'asset' && scope.base && !NOT_RELATIVE.test(typed as string)) ? beside(typed as string, scope.base) : typed;
    }

    return binding;
};
