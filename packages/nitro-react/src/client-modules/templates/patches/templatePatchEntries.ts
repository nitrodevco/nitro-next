/**
 * What an extension adds besides a patch, as `templatePatches.ts` keeps it: a binding of an element,
 * and a hook run after a window's own `arrange`.
 */
import { TemplateBinding, TemplateContext, TemplateExtensionArrange, TemplateItemContext } from '@nitrodevco/nitro-theme';

/**
 * A binding, or what it is for a window's context - and, for an item binding (`items`), for the clone
 * of its list it is drawing (`item`: its key, its index in the list, the list's name).
 */
export type TemplateExtensionBinding = TemplateBinding | ((context: TemplateContext, item?: TemplateItemContext, itemContext?: TemplateContext) => TemplateBinding);

export interface ExtensionBinding {
    owner: string;
    template: string;
    /** The element's owned name, `<owner>:<name>`; with `override`, the name as the window's code has it. */
    element: string;
    binding: TemplateExtensionBinding;
    /** Over the window's own binding of the element, for the fields it sets (`bind(..., { override: true })`). */
    override: boolean;
    /** In each clone of a list the element is in (a row the code adds per room), not the window (`bind(..., { items: true })`). */
    items: boolean;
    /** Where it is laid among the others, as a patch is by its `order`: a patch's `bind` op takes the patch's, a module's binding 0. */
    order: number;
}

export interface ExtensionArrange {
    owner: string;
    template: string;
    arrange: TemplateExtensionArrange;
    /** Where it runs among the others, as a binding is laid: a patch's `arrange` op takes the patch's `order`, a module's arrange 0. */
    order: number;
}
