import type { TemplateElement } from '../templateData';
import { SCROLLABLE_TAGS } from './layoutTags';

/** `WindowController.findChildByName` - `findTemplateChild`, kept here so the layout imports nothing outside itself. */
const findChildByName = (children: readonly TemplateElement[], name: string): TemplateElement | undefined => children.find(child => child.name === name)
    ?? children.reduce<TemplateElement | undefined>((found, child) => found ?? findChildByName(child.children, name), undefined);

/** The `IItemListWindow` / `IItemGridWindow`s a standalone scrollbar scrolls here. */
const ITEM_LIST_TAGS = new Set([ 'itemlist', 'itemlist_vertical', 'itemlist_horizontal', 'itemgrid', 'itemgrid_vertical' ]);

/** Every `IScrollableWindow`: the item lists and grids, the scrollable lists, and the texts (`ITextWindow`). */
const SCROLLABLE_WINDOW_TAGS = new Set([ ...ITEM_LIST_TAGS, ...SCROLLABLE_TAGS, 'text', 'input', 'html', 'formatted_text' ]);

/**
 * The texts a layout's own scrollbar scrolls: a text field, which scrolls its own text (`TextInput`'s
 * `scroll`), and an `html` text (`HTMLTextController`: the habbo pages viewer's `content`), drawn as a
 * viewport over its whole text.
 */
const SCROLLED_TEXT_TAGS = new Set([ 'input', 'html' ]);

/** A layout's own scrollbars (`ScrollBarController`). */
export const TEMPLATE_SCROLLBAR_TAGS: Readonly<Record<string, 'vertical' | 'horizontal'>> = {
    scrollbar_vertical: 'vertical',
    scrollbar_horizontal: 'horizontal',
};

/**
 * Each standalone scrollbar's target, as `ScrollBarController.resolveScrollTarget` finds it: the window
 * its `scrollable` var names - an ancestor of that name, else one under its parent
 * (`findChildByName`) - else its parent, when that scrolls, else the parent's first child that does.
 * An item list or grid, a text field (`input`: `TextController` is an `IScrollableWindow`) or an `html`
 * text is kept as a target; any other text is not scrolled yet, and its scrollbar is linked to nothing.
 */
export const linkTemplateScrollbars = (elements: readonly TemplateElement[]): Map<TemplateElement, TemplateElement> => {
    const links = new Map<TemplateElement, TemplateElement>();
    const resolve = (name: string | undefined, ancestors: readonly TemplateElement[]): TemplateElement | undefined => {
        const parent = ancestors[ancestors.length - 1];

        if (name) {
            const named = ancestors.findLast(ancestor => ancestor.name === name)
                ?? findChildByName(parent?.children ?? elements, name);

            if (named && SCROLLABLE_WINDOW_TAGS.has(named.tag)) return named;
        }

        if (parent && SCROLLABLE_WINDOW_TAGS.has(parent.tag)) return parent;

        return (parent?.children ?? elements).find(child => SCROLLABLE_WINDOW_TAGS.has(child.tag));
    };
    const walk = (element: TemplateElement, ancestors: TemplateElement[]) => {
        if (TEMPLATE_SCROLLBAR_TAGS[element.tag]) {
            const scrollable = element.vars.scrollable;
            const target = resolve(typeof scrollable === 'string' ? scrollable : undefined, ancestors);

            if (target && (ITEM_LIST_TAGS.has(target.tag) || SCROLLED_TEXT_TAGS.has(target.tag))) links.set(element, target);
        }

        ancestors.push(element);

        for (const child of element.children) walk(child, ancestors);

        ancestors.pop();
    };

    for (const element of elements) walk(element, []);

    return links;
};
