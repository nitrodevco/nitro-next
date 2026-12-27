/**
 * Finds the patch `set` ops that change nothing drawn: a field the window's code binds is drawn from
 * the code instead (`TemplateView` reads `binding ?? element`), so they are reported as
 * `ineffective`, not `applied`. The exception is the window's own frame, whose root `style`, `color`
 * and `position` go over the code's (`rootFrameOverride`). Not in Flash.
 */
import { ROOT_FRAME_FIELDS, TemplatePatchSet } from '../utils/frameOverrides';
import { resolveTemplateNames, TemplateBinding, TemplateBindings } from './templateBindings';
import type { Template } from './templateData';
import type { TemplateElementChanges, TemplatePatchIneffective } from './templatePatch';

/** The binding fields drawn instead of each `set` field. */
const SHADOWED_BY: Partial<Record<keyof TemplateElementChanges, readonly (keyof TemplateBinding)[]>> = {
    caption: [ 'caption', 'htmlText' ],
    color: [ 'color' ],
    style: [ 'style' ],
    hidden: [ 'visible' ],
    background: [ 'background' ],
    blend: [ 'blend' ],
};

/** A frame window: its one root is a frame. */
export const templateRootIsFrame = (template: Template) => template.elements.length === 1 && template.elements[0].tag === 'frame';

/** Also reports a `position` on anything but the window's own frame, since nothing draws it. */
export const ineffectiveTemplateSets = (templateId: string, template: Template, sets: readonly TemplatePatchSet[], bindings: TemplateBindings | undefined): TemplatePatchIneffective[] => {
    const rootFrame = templateRootIsFrame(template);
    const keys = [ ...new Set([ ...sets.map(set => set.element), ...Object.keys(bindings ?? {}) ]) ];
    const { targets } = resolveTemplateNames(template.elements, keys);
    const bound = new Map<unknown, TemplateBinding>();

    for (const [ key, binding ] of Object.entries(bindings ?? {})) {
        const element = targets.get(key);

        if (element && binding) bound.set(element, { ...bound.get(element), ...binding });
    }

    const ineffective: TemplatePatchIneffective[] = [];

    for (const { owner, element: key, set } of sets) {
        const root = key === '';
        const binding = bound.get(targets.get(key));

        for (const property of Object.keys(set) as (keyof TemplateElementChanges)[]) {
            if (set[property] === undefined) continue;

            if (root && rootFrame && ROOT_FRAME_FIELDS.includes(property)) continue;

            const shadowed = (property === 'position')
                ? true
                : !!binding && (SHADOWED_BY[property] ?? []).some(field => binding[field] !== undefined);

            if (shadowed) ineffective.push({ template: templateId, owner, element: key, property });
        }
    }

    return ineffective;
};
