/**
 * Not Flash's: which template a window's part was built from, so the inspector and preview host name
 * a pressed element in the part's own template (its id and patch key), not the list holding it. Weak
 * maps only.
 */
import type { Template, TemplateElement } from './templateData';

const parts = new WeakMap<TemplateElement, Template>();
const prototypes = new WeakMap<TemplateElement, string>();
const ids = new WeakMap<Template, string>();

/** Notes that `element` is a clone of `template`'s root. */
export const noteTemplatePart = (element: TemplateElement, template: Template) => {
    parts.set(element, template);
};

/** The template `element` is a clone of the root of, if it is one. */
export const templatePartOf = (element: TemplateElement): Template | undefined => parts.get(element);

/**
 * Notes that `element` is a clone of the window's own element `key` names (a list row), so a press
 * names the row's prototype.
 */
export const noteTemplatePrototype = (element: TemplateElement, key: string) => {
    prototypes.set(element, key);
};

/** The key of the window's element `element` is a clone of, if it is one. */
export const templatePrototypeOf = (element: TemplateElement): string | undefined => prototypes.get(element);

/** Notes a template's id (`<library>/<asset>`), as its library has it. */
export const noteTemplateId = (template: Template, id: string) => {
    ids.set(template, id);
};

/** A template's id, if its library noted it. */
export const templateIdOf = (template: Template): string | undefined => ids.get(template);
