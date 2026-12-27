import { TemplateElement } from '../templateData';
import { templateUsesParentGraphics } from '../templateLayout';

/** Whether the whole subtree draws into its parent's graphic context. */
const drawsIntoParentOnly = (element: TemplateElement): boolean => templateUsesParentGraphics(element) && element.children.every(drawsIntoParentOnly);

type DisplayRect = { x: number; y: number; width: number; height: number };

const displayRects = new WeakMap<TemplateElement, DisplayRect[]>();

/**
 * The areas, in parent space, of a window's display objects: all of it with its own graphic context,
 * else the descendants that have one.
 */
const displayRectsOf = (element: TemplateElement): DisplayRect[] => {
    let rects = displayRects.get(element);

    if (rects) return rects;

    const collect = (window: TemplateElement, x: number, y: number, out: DisplayRect[]) => {
        for (const child of window.children) {
            if (templateUsesParentGraphics(child)) collect(child, x + child.x, y + child.y, out);
            else out.push({ x: x + child.x, y: y + child.y, width: child.width, height: child.height });
        }

        return out;
    };

    rects = templateUsesParentGraphics(element) ? collect(element, element.x, element.y, []) : [ { x: element.x, y: element.y, width: element.width, height: element.height } ];
    displayRects.set(element, rects);

    return rects;
};

const overlaps = (element: TemplateElement, rects: DisplayRect[]) => rects.some(rect => (element.x < (rect.x + rect.width)) && (rect.x < (element.x + element.width)) && (element.y < (rect.y + rect.height)) && (rect.y < (element.y + element.height)));

/**
 * The order a window's children draw in. A child whose whole subtree draws into the window's context
 * lies under every display object, so it goes under an earlier sibling's where they meet
 * (`bottom_bar_left`'s border under its arrows' regions). Otherwise it keeps its place, over an
 * earlier sibling's face in the same context (the badges page's `filter.rarity` over
 * `options_container`).
 *
 * A child drawn into the context with its own-context windows under it is `split`: only its context
 * drawing moves under, while those windows stay above the earlier sibling (the reward track's
 * `rewards` panel).
 *
 * A sibling drawn into the context itself stays under the later child, as the bitmap draws in tree
 * order, but its own-context windows are `lifted` over that child.
 */
export const childDrawOrder = (element: TemplateElement): { order: number[]; moved: Set<number>; split: Set<number>; lifted: Map<number, number> } => {
    const order: number[] = [];
    const moved = new Set<number>();
    const split = new Set<number>();
    const lifted = new Map<number, number>();
    // Computed once, as long lists check each item against every earlier one.
    const inParent = element.children.map(child => templateUsesParentGraphics(child));
    const withOwnWindows: number[] = [];

    element.children.forEach((child, index) => {
        if (!inParent[index]) {
            order.push(index);

            return;
        }

        // An earlier sibling drawn into the context with windows of their own: its face stays under
        // this child, and only those windows rise over it (`club_center_xml`'s post-it).
        for (const earlierIndex of withOwnWindows) {
            if (overlaps(child, displayRectsOf(element.children[earlierIndex]))) lifted.set(earlierIndex, index);
        }

        if (!drawsIntoParentOnly(child)) withOwnWindows.push(index);

        const under = order.findIndex(earlier => !inParent[earlier] && overlaps(child, displayRectsOf(element.children[earlier])));

        if (under < 0) {
            order.push(index);
        } else {
            order.splice(under, 0, index);
            moved.add(index);

            if (!drawsIntoParentOnly(child)) split.add(index);
        }
    });

    return { order, moved, split, lifted };
};
