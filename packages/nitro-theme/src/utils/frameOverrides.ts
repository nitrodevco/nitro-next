/**
 * `frame.overrides`: the hotel variable a theme uses to restyle windows Nitro draws with a `Frame`
 * of their own, not from a template (wired setup). Template patches naming the frame or a template's
 * root go over it (`useFrameOverride`). Not in Flash.
 *
 * `{ "<frame id or window name>": { "variant": "<style>", "color": "#rrggbb" } }`, the object or its
 * JSON text; Turbo merges each plugin's entries.
 * - `variant`: the frame style (`FrameProps.variant`).
 * - `color`: its tint, `#rrggbb`, `0xRRGGBB` / `0xAARRGGBB` text or a number.
 * - `position` (`{ "x": 84, "y": 153 }`, from the desktop's top left): where any framed window,
 *   template ones included, first opens; where the player left it still wins.
 *
 * An entry replaces only what it gives of the code's values.
 */
import { useSyncExternalStore } from 'react';

import { useThemeConfigValue } from '../host';
import { EMPTY_TEMPLATE_CONTEXT, sortTemplatePatches, TemplateContext, TemplateElementChanges, TemplatePatch, templatePatchMatches, TemplatePatchOp } from '../template/templatePatch';
import { parseCssHexColor, toCssHexColor } from './cssHexColor';

/** The variable's key. */
export const FRAME_OVERRIDES_KEY = 'frame.overrides';

/**
 * The frame style with no skin, shadow, header or scaler, and no cropping. It is still a window:
 * raised on press, dragged by any press its content does not take, and kept where left. Set with
 * `frame.overrides` (`{ "variant": "none" }`) or a template patch (`set: { style: 'none' }`). Not in
 * Flash.
 */
export const FRAMELESS_VARIANT = 'none';

export const isFramelessVariant = (variant: unknown) => variant === FRAMELESS_VARIANT;

export interface FrameOverride {
    variant?: string;
    /** `#rrggbb`. */
    color?: string;
    /** In whole pixels; wins over the code's `defaultPosition` and `centered`. */
    position?: { x: number; y: number };
}

/** What `parseCssHexColor` reads, rejecting what it would half-read (`blue`). */
const HEX_COLOR = /^(#|0x)?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const colorOf = (value: unknown): string | undefined => {
    const number = (typeof value === 'number') ? value : (typeof value === 'string' && HEX_COLOR.test(value.trim())) ? parseCssHexColor(value) : Number.NaN;

    return Number.isFinite(number) ? toCssHexColor(number) : undefined;
};

const positionOf = (value: unknown): { x: number; y: number } | undefined => {
    if (!value || typeof value !== 'object') return undefined;

    const { x, y } = value as Record<string, unknown>;

    return (typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y)) ? { x: Math.trunc(x), y: Math.trunc(y) } : undefined;
};

const read = (value: unknown): ReadonlyMap<string, FrameOverride> => {
    const overrides = new Map<string, FrameOverride>();
    let parsed = value;

    if (typeof parsed === 'string') {
        try {
            parsed = JSON.parse(parsed) as unknown;
        } catch {
            return overrides;
        }
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return overrides;

    for (const [ key, entry ] of Object.entries(parsed as Record<string, unknown>)) {
        if (!entry || typeof entry !== 'object') continue;

        const { variant, color, position } = entry as Record<string, unknown>;
        const override: FrameOverride = {
            ...(((typeof variant === 'string' && variant.length) || typeof variant === 'number') && { variant: String(variant) }),
            ...((colorOf(color) !== undefined) && { color: colorOf(color) }),
            ...((positionOf(position) !== undefined) && { position: positionOf(position) }),
        };

        if (override.variant !== undefined || override.color !== undefined || override.position !== undefined) overrides.set(key, override);
    }

    return overrides;
};

/** Cached, as the variable is the same value render after render. */
let last: { value: unknown; overrides: ReadonlyMap<string, FrameOverride> } | undefined;

/** Empty for no value or a non-object. */
export const parseFrameOverrides = (value: unknown): ReadonlyMap<string, FrameOverride> => {
    const cached = last;

    if (cached && cached.value === value) return cached.overrides;

    const overrides = read(value);

    last = { value, overrides };

    return overrides;
};

/** By id first, then window name. */
export const frameOverrideOf = (value: unknown, id: string | undefined, name?: string): FrameOverride | undefined => {
    if (value === undefined || value === null || value === '') return undefined;

    const overrides = parseFrameOverrides(value);

    return ((id !== undefined) ? overrides.get(id) : undefined) ?? ((name !== undefined) ? overrides.get(name) : undefined);
};

/**
 * The `set` ops' look for a framed window from its root (`''`): `style`, `color` (`0xAARRGGBB`) and
 * `position`. They go over the code's bindings and `frame.overrides`, so one patch restyles a window
 * whose code colours its own frame (the catalogue's).
 */
export interface TemplatePatchSet {
    owner: string;
    /** The element as the op names it (`''` the root). */
    element: string;
    set: TemplateElementChanges;
}

/** In the order they apply. */
export const templatePatchSets = (patches: readonly TemplatePatch[], id: string, context: TemplateContext = EMPTY_TEMPLATE_CONTEXT): TemplatePatchSet[] => sortTemplatePatches(patches.filter(patch => templatePatchMatches(patch.template, id)))
    .flatMap((patch) => {
        let ops: readonly TemplatePatchOp[];

        try {
            ops = (typeof patch.ops === 'function') ? patch.ops(context) : patch.ops;
        } catch {
            // Reported where the template is patched (`applyTemplatePatches`).
            return [];
        }

        return ops.flatMap(op => (('set' in op) ? [ { owner: patch.owner, element: op.element, set: op.set } ] : []));
    });

/** Later ops win; `undefined` for nothing. */
export const rootFrameOverride = (sets: readonly TemplatePatchSet[]): FrameOverride | undefined => {
    let override: FrameOverride | undefined;

    for (const { element, set } of sets) {
        if (element !== '') continue;

        const style = ((typeof set.style === 'string' && set.style.length) || typeof set.style === 'number') ? String(set.style) : undefined;
        const color = (typeof set.color === 'number' && Number.isFinite(set.color)) ? toCssHexColor(set.color) : undefined;
        const position = positionOf(set.position);

        if (style === undefined && color === undefined && position === undefined) continue;

        override = { ...override, ...((style !== undefined) && { variant: style }), ...((color !== undefined) && { color }), ...((position !== undefined) && { position }) };
    }

    return override;
};

/** The window draws these whatever its code binds. */
export const ROOT_FRAME_FIELDS: readonly (keyof TemplateElementChanges)[] = [ 'style', 'color', 'position' ];

/** `undefined` when neither has anything; `over`'s fields replace `under`'s. */
export const layerFrameOverrides = (under: FrameOverride | undefined, over: FrameOverride | undefined): FrameOverride | undefined => ((under && over) ? { ...under, ...over } : (over ?? under));

/**
 * What patches naming an untemplated frame by id (`{ "template": "wired-setup", ... }`) give it. The
 * app sets it (`setFramePatchLooks`); unset, no frame takes one.
 */
export type FramePatchLooks = (id: string) => FrameOverride | undefined;

const NO_LOOKS: FramePatchLooks = () => undefined;
let framePatchLooks: FramePatchLooks = NO_LOOKS;
const lookListeners = new Set<() => void>();

const subscribeFramePatchLooks = (listener: () => void) => {
    lookListeners.add(listener);

    return () => lookListeners.delete(listener);
};

const getFramePatchLooks = () => framePatchLooks;

/** Every `Frame` draws again. */
export const setFramePatchLooks = (looks: FramePatchLooks | undefined) => {
    framePatchLooks = looks ?? NO_LOOKS;

    for (const listener of lookListeners) listener();
};

export const useFramePatchLook = (id: string | undefined): FrameOverride | undefined => {
    const looks = useSyncExternalStore(subscribeFramePatchLooks, getFramePatchLooks);

    return (id !== undefined) ? looks(id) : undefined;
};

/**
 * Lowest first: the code's values, `frame.overrides` (by id, then window name), a patch naming the
 * frame id, a patch on the template's root (`patch`).
 */
export const useFrameOverride = (id: string | undefined, name: string | undefined, patch?: FrameOverride): FrameOverride | undefined => layerFrameOverrides(
    layerFrameOverrides(frameOverrideOf(useThemeConfigValue<unknown>(FRAME_OVERRIDES_KEY), id, name), useFramePatchLook(id)),
    patch,
);
