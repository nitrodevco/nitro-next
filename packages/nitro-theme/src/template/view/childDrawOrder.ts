import { TemplateElement } from '../templateData';
import { templateUsesParentGraphics } from '../templateLayout';

/** Whether nothing in a window's subtree is a display object of its own: all of it draws into its parent's graphic context. */
const drawsIntoParentOnly = (element: TemplateElement): boolean => templateUsesParentGraphics(element) && element.children.every(drawsIntoParentOnly);

type DisplayRect = { x: number; y: number; width: number; height: number };

const displayRects = new WeakMap<TemplateElement, DisplayRect[]>();

/**
 * Where a window has display objects of its own, in its parent's space: all of it when it has its
 * own graphic context, else its descendants that do - its face goes into the parent's context.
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
 * The order a window's children draw in. What draws into the window's own graphic context lies
 * under every display object over it, so a child whose whole subtree draws into the context goes
 * under an earlier sibling's display objects where it meets them - a later sibling's border
 * cannot cover a region inside an earlier container (`bottom_bar_left`'s border over its arrows'
 * regions). Elsewhere it keeps its place, over the earlier sibling's face drawn into the same
 * context (the badges page's `filter.rarity` over `options_container`).
 *
 * A child drawn into the context with windows of their own under it goes there too, `split`: only
 * what it draws into the context moves, while those windows - child contexts nested in its own
 * (`WindowController.addChild`) - stay over the earlier sibling's. The reward track's `rewards`
 * panel lies under `cutout`'s profile and curve, its prizes and bar over them.
 *
 * Only a sibling with a context of its own is a display object to go under. One drawn into the
 * context itself stays under the later child, as the one bitmap draws them in tree order, and its
 * own-context windows are `lifted` over it instead: drawn after the last such child they meet.
 */
export const childDrawOrder = (element: TemplateElement): { order: number[]; moved: Set<number>; split: Set<number>; lifted: Map<number, number> } => {
    const order: number[] = [];
    const moved = new Set<number>();
    const split = new Set<number>();
    const lifted = new Map<number, number>();
    // Each child's kind, once: a long list's items are each checked against every earlier one.
    const inParent = element.children.map(child => templateUsesParentGraphics(child));
    const withOwnWindows: number[] = [];

    element.children.forEach((child, index) => {
        if (!inParent[index]) {
            order.push(index);

            return;
        }

        // An earlier sibling drawn into the context itself, with windows of their own under it: its
        // face stays under this child, in tree order in the one bitmap, and only those windows rise
        // over it - `club_center_xml`'s post-it over the blue box, under its link.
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
