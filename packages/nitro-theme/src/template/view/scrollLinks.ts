import { createContext } from 'react';

import { TemplateElement } from '../templateData';
import { linkTemplateScrollbars, TEMPLATE_SCROLLBAR_TAGS } from '../templateLayout';
import { TemplateScrollAxis } from '../templateScrollStore';

/** Each standalone scrollbar's target (`linkTemplateScrollbars`), each target's axes, and the targets. */
interface ScrollLinks {
    scrollbars: ReadonlyMap<TemplateElement, TemplateElement>;
    scrollAxes: ReadonlyMap<TemplateElement, ReadonlySet<TemplateScrollAxis>>;
    scrollTargets: ReadonlySet<TemplateElement>;
}

/** Kept apart from `TemplateViewContext` because they change with the elements (clones coming and going). */
export const ScrollLinksContext = createContext<ScrollLinks>({ scrollbars: new Map(), scrollAxes: new Map(), scrollTargets: new Set() });

/** Cached by the elements array, which stays the same while nothing changes. */
const SCROLL_LINKS = new WeakMap<readonly TemplateElement[], ScrollLinks>();

export const scrollLinksOf = (elements: readonly TemplateElement[]): ScrollLinks => {
    let links = SCROLL_LINKS.get(elements);

    if (!links) {
        const scrollbars = linkTemplateScrollbars(elements);
        const scrollAxes = new Map<TemplateElement, Set<TemplateScrollAxis>>();

        for (const [ scrollbar, target ] of scrollbars) scrollAxes.set(target, new Set([ ...(scrollAxes.get(target) ?? []), TEMPLATE_SCROLLBAR_TAGS[scrollbar.tag] ]));

        links = { scrollbars, scrollAxes, scrollTargets: new Set(scrollAxes.keys()) };
        SCROLL_LINKS.set(elements, links);
    }

    return links;
};
