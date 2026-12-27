/**
 * What an extension adds besides a patch: a binding of an element, and a hook run after a window's
 * own `arrange`.
 */
import { TemplateBinding, TemplateContext, TemplateExtensionArrange, TemplateItemContext } from '@nitrodevco/nitro-theme';

/**
 * A binding, or a function giving it for a window's context. For an item binding (`items`), `item`
 * is the clone being drawn.
 */
export type TemplateExtensionBinding = TemplateBinding | ((context: TemplateContext, item?: TemplateItemContext, itemContext?: TemplateContext) => TemplateBinding);

export interface ExtensionBinding {
    owner: string;
    template: string;
    /** The element's owned name, `<owner>:<name>`; with `override`, the name in the window's code. */
    element: string;
    binding: TemplateExtensionBinding;
    /** Applies over the window's own binding, for the fields it sets (`bind(..., { override: true })`). */
    override: boolean;
    /**
     * Applies in each clone of a list the element is in (a row the code adds per room), not the
     * window (`bind(..., { items: true })`).
     */
    items: boolean;
    /** Order among the bindings: a patch's `bind` op takes the patch's `order`, a module's binding 0. */
    order: number;
}

export interface ExtensionArrange {
    owner: string;
    template: string;
    arrange: TemplateExtensionArrange;
    /** Order among the arranges: a patch's `arrange` op takes the patch's `order`, a module's arrange 0. */
    order: number;
}
