/**
 * Where each template element ends up once its window's rules have run, not the rect its XML gives.
 *
 * Ports the part of Flash's window system that moves and sizes windows, in the same order:
 * `WindowController`'s rectangle and events, text auto sizing, list arrangement and a frame's
 * content area. Drawing, mouse and the "pre" events are left out, and window types' own skin layouts
 * are the theme components', except a frame's content area.
 *
 * This module and `layout/` import nothing but each other, so they run under Node with no stubs.
 *
 * Not ported: the layout of a text whose caption is still empty, and a standalone scrollbar
 * scrolling a text that is not a field.
 */
import { BoxSizerWindow } from './layout/BoxSizerWindow';
import { createLayoutWindow } from './layout/createLayoutWindow';
import { flashBool } from './layout/layoutValues';
import type { LayoutWindow } from './layout/LayoutWindow';
import { ListContainer } from './layout/ListContainer';
import { ListWindow } from './layout/ListWindow';
import { ScrollableWindow } from './layout/ScrollableWindow';
import type { TemplateLayoutInput, TemplateRect } from './layout/templateLayoutTypes';
import { templateParamBits, templateUsesParentGraphics, WindowParam as P } from './layout/WindowParam';
import type { TemplateElement, TemplateValue } from './templateData';

export { findLayoutChildByName, getLayoutChildByName, getLayoutListItems } from './layout/layoutLookup';
export { templateTextMargins } from './layout/layoutText';
export { LayoutWindow } from './layout/LayoutWindow';
export type { TemplateButtonLabel, TemplateLayoutInput, TemplateRect, TemplateScroll, TemplateTextSize } from './layout/templateLayoutTypes';
export { linkTemplateScrollbars, TEMPLATE_SCROLLBAR_TAGS } from './layout/templateScrollbars';
export { templateUsesParentGraphics } from './layout/WindowParam';

const BITMAP_TAGS = new Set([ 'bitmap', 'static_bitmap' ]);

/**
 * `fit_size_to_contents`: once it has its bitmap, the window takes the bitmap's size times its zoom,
 * width then height.
 */
const fitBitmapToContents = (window: LayoutWindow, element: TemplateElement, input: TemplateLayoutInput): void => {
    if (!BITMAP_TAGS.has(element.tag) || !(flashBool(element.vars.fit_size_to_contents) || input.fitsToBitmapOf?.(element))) return;

    const size = input.bitmapSizeOf?.(element);

    if (!size) return;

    const zoom = (value: TemplateValue | undefined) => (value !== undefined && Number.isFinite(Number(value)) ? Number(value) : 1);

    window.setWidth(Math.abs(size.width * zoom(element.vars.zoom_x)));
    window.setHeight(Math.abs(size.height * zoom(element.vars.zoom_y)));
};

/**
 * `WindowParser.parseSingleWindowEntity`'s order: made with no caption (and no parent under an
 * iterable one), limited, captioned, then pushed onto an iterable parent (a centred window that
 * moved is first put back), then its children.
 */
const build = (element: TemplateElement, parent: LayoutWindow | undefined, input: TemplateLayoutInput, windows: Map<TemplateElement, LayoutWindow>, clones: { element: TemplateElement; parent: LayoutWindow }[], deferPush: boolean = false): LayoutWindow => {
    const layoutRect = { x: element.x, y: element.y, width: element.width, height: element.height };
    const param = templateParamBits(element);
    const underIterable = !!parent?.iterable;
    const window = createLayoutWindow(element, layoutRect, param, underIterable ? undefined : parent, input);
    const [ minWidth, maxWidth, minHeight, maxHeight ] = element.limits ?? [ null, null, null, null ];

    fitBitmapToContents(window, element, input);

    if (minWidth !== null) window.minWidth = minWidth;
    if (maxWidth !== null) window.maxWidth = maxWidth;
    if (minHeight !== null) window.minHeight = minHeight;
    if (maxHeight !== null) window.maxHeight = maxHeight;

    window.limit();
    window.setCaption(input.builtCaptionOf?.(element) ?? input.captionOf(element), input);
    window.visible = !element.hidden;

    if (parent && underIterable) {
        if (window.x !== layoutRect.x || window.y !== layoutRect.y || window.width !== layoutRect.width || window.height !== layoutRect.height) {
            if ((param & P.hCenter) === P.hCenter) window.setX(layoutRect.x);
            if ((param & P.vCenter) === P.vCenter) window.setY(layoutRect.y);
        }

        if (!deferPush) parent.push(window);
    }

    windows.set(element, window);

    // A clone the code adds (`itemKey`) comes after the window it goes into is built and set up.
    for (const child of element.children) {
        if (child.itemKey !== undefined) clones.push({ element: child, parent: window });
        else build(child, window, input, windows, clones);
    }

    return window;
};

/**
 * Builds every window as `WindowParser` does, then applies the code's visibility and re-arranges
 * each list.
 */
export const buildTemplateWindows = (elements: readonly TemplateElement[], input: TemplateLayoutInput): Map<TemplateElement, LayoutWindow> => {
    const windows = new Map<TemplateElement, LayoutWindow>();

    const windowOf = (element: TemplateElement) => windows.get(element);
    // A scope (template or clone) is built and set up by its code before its clones, as window code
    // does. A clone for a list or grid is set up before the list takes it, as a grid sizes its
    // columns by its items; a view attached to a container is added first, then sized against it.
    const buildScope = (element: TemplateElement, parent: LayoutWindow | undefined) => {
        const clones: { element: TemplateElement; parent: LayoutWindow }[] = [];
        const deferPush = (parent instanceof ListWindow) || (parent instanceof ScrollableWindow);
        const window = build(element, parent, input, windows, clones, deferPush);

        // The captions the code sets on the built window (`findChildByName("count").caption = ...`).
        if (input.builtCaptionOf) {
            const setCaptions = (scope: TemplateElement) => {
                const window = windows.get(scope);

                if (!window) return;

                if (input.builtCaptionOf?.(scope) !== undefined) window.setCaption(input.captionOf(scope), input);

                for (const child of scope.children) setCaptions(child);
            };

            setCaptions(element);
        }

        input.setupOf?.(element)?.(windowOf);

        // `TemplateItem.append`: the code's `addListItem`, which leaves the rest of the list where it is.
        if (deferPush && element.appended && (parent instanceof ListWindow)) parent.addListItem(window);
        else if (deferPush) parent?.push(window);

        for (const clone of clones) buildScope(clone.element, clone.parent);
    };

    for (const element of elements) buildScope(element, undefined);

    if (input.visibleOf) {
        // `WE_CHILD_VISIBILITY`: the lists and boxes whose items were shown or hidden arrange them again.
        const lists = new Set<ListWindow | BoxSizerWindow>();

        for (const [ element, window ] of windows) {
            const visible = input.visibleOf(element);

            if (visible === window.visible) continue;

            window.visible = visible;

            const list = window.parent instanceof ListContainer ? window.parent.parent : undefined;

            if (list instanceof ListWindow) lists.add(list);
            if (window.parent instanceof BoxSizerWindow) lists.add(window.parent);
        }

        for (const list of lists) list.arrange();
    }

    for (const window of windows.values()) {
        if (window instanceof ScrollableWindow) window.updateScrollbar();
    }

    return windows;
};

/**
 * The lists place their items themselves, not at the items' own `x`/`y`. `arranged` ones are placed
 * by the window model, the others flowed by the renderer.
 */
export const TEMPLATE_LISTS: Readonly<Record<string, { direction: 'column' | 'row'; wrap?: boolean; scroll?: boolean; arranged?: boolean }>> = {
    itemlist: { direction: 'column', arranged: true },
    itemlist_vertical: { direction: 'column', arranged: true },
    itemlist_horizontal: { direction: 'row', arranged: true },
    itemgrid: { direction: 'row', wrap: true, arranged: true },
    itemgrid_vertical: { direction: 'row', wrap: true, arranged: true },
    scrollable_itemlist_vertical: { direction: 'column', scroll: true, arranged: true },
    scrollable_itemgrid_vertical: { direction: 'row', wrap: true, scroll: true, arranged: true },
    selector_list: { direction: 'row' },
};

/**
 * A window's rect in its parent element's, adding in the windows between that are no element (a
 * list's container, grid columns) but not a frame's content area, which `Frame` places.
 */
const rectInParentElement = (window: LayoutWindow): TemplateRect => {
    const rect = window.rect;

    for (let parent = window.parent; parent && (!parent.element || parent.skinPart) && !parent.frameContent && !parent.scrollContent; parent = parent.parent) {
        rect.x += parent.x;
        rect.y += parent.y;
    }

    return rect;
};

/**
 * What a window's code does once built: moves and sizes windows by what it measures, through
 * `setRectangle` so events run.
 */
export type TemplateArrange = (windowOf: (element: TemplateElement) => LayoutWindow | undefined) => void;

/**
 * Every element's rect. With `size` (code or the scaler), each root window is resized to it and its
 * children follow by relative scale.
 */
export const layoutTemplate = (elements: readonly TemplateElement[], input: TemplateLayoutInput, size?: { width: number; height: number }, arrange?: TemplateArrange): Map<TemplateElement, TemplateRect> => {
    const rects = new Map<TemplateElement, TemplateRect>();
    const windows = buildTemplateWindows(elements, input);

    if (size) {
        for (const element of elements) {
            const window = windows.get(element);

            window?.setRectangle(window.x, window.y, size.width, size.height);
        }
    }

    // The window's code, once it is built and sized: what it places by what it measures.
    arrange?.(element => windows.get(element));

    for (const [ element, window ] of windows) {
        // What the code sized in a list may have taken it past its height, or back under it.
        if (arrange && (window instanceof ScrollableWindow)) window.updateScrollbar();

        const rect = rectInParentElement(window);

        if (arrange && !window.visible && (input.visibleOf?.(element) ?? !element.hidden)) rect.hidden = true;

        if (window instanceof ScrollableWindow && window.list) {
            const { list, scrollbar } = window;

            rect.scroll = {
                viewport: list.rect,
                scrollbar: scrollbar?.visible ? { ...scrollbar.rect, style: scrollbar.element?.style } : undefined,
                content: { width: list.container.width, height: list.container.height },
            };
        }

        if (window.fontSize !== undefined) rect.fontSize = window.fontSize;

        if (window instanceof ListWindow && input.scrollTargets?.has(element)) rect.scrollContent = { width: window.container.width, height: window.container.height };

        rects.set(element, rect);
    }

    // Clipping (true by default) cuts only what is drawn into the window's own graphic context:
    // children with `use_parent_graphic_context`. A child with its own context is not cut (the VIP
    // page's `hccenter_link` rises out of its container), and one that does not clip lets its
    // children past it, up to the next window that does. Marked only where something is cut, to
    // avoid needless masks. A frame's and bubble's components clip their own content.
    const placesOwnChildren = (element: TemplateElement, rect: TemplateRect) => element.tag === 'frame' || element.tag === 'bubble' || !!rect.scroll || !!rect.scrollContent;

    /** Whether a window under `element`, whose origin is at (`x`, `y`) in the clipping window, reaches outside that one. */
    const reachesOutside = (element: TemplateElement, clip: TemplateRect, x: number, y: number): boolean => element.children.some((child) => {
        const inner = templateUsesParentGraphics(child) ? rects.get(child) : undefined;

        if (!inner) return false;

        const left = x + inner.x;
        const top = y + inner.y;

        if (left < 0 || top < 0 || left + inner.width > clip.width || top + inner.height > clip.height) return true;

        return child.clipping === false && !placesOwnChildren(child, inner) && reachesOutside(child, clip, left, top);
    });

    for (const [ element, rect ] of rects) {
        if (element.clipping === false || placesOwnChildren(element, rect)) continue;
        if (reachesOutside(element, rect, 0, 0)) rect.clip = true;
    }

    return rects;
};
