/**
 * Where each element of a template ends up once its window's rules have run: the rect a
 * `WindowController` settles on after `WindowParser` builds it, rather than the rect its XML gives.
 *
 * It ports the part of Flash's window system that decides where windows end up, so a template is
 * laid out by the same rules and in the same order: `WindowController`'s rectangle, parent/child
 * and resize events, the text controllers' auto sizing, `ItemListController`'s arrangement and a
 * frame's content area - built the way `WindowParser.parseSingleWindowEntity` builds a layout.
 *
 * Only what moves or sizes a window is kept: no drawing, graphics contexts, mouse or dynamic
 * styles. The "pre" events (`WE_RESIZE`, `WE_RELOCATE`) are left out, as nothing here
 * prevents them. Each window type's own skin layout (the element description `SkinParserUtil` parses) is left
 * to the theme's components, except a frame's content area, which children are placed in.
 *
 * Not yet: a text's layout while its caption is still empty, and a standalone scrollbar scrolling a
 * text that is not a field.
 *
 * Each window class is a module of `layout/`, as `WindowParser` makes them (`createLayoutWindow`).
 * This module and `layout/` import nothing but each other, so they run under Node with no stubs.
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
 * `BitmapDataController.fitSize` (`fit_size_to_contents`): once it has its bitmap, the window takes
 * the bitmap's size times its zoom - `width` and then `height`, each through `setRectangle`.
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
 * `WindowParser.parseSingleWindowEntity`: the window made with no caption and - under an iterable
 * parent - no parent; its limits applied; its caption set; then, under an iterable parent, a
 * centred window that moved while it was made put back at its layout position and pushed onto the
 * parent; then its children, in order.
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
 * Every element's window, built as `WindowParser` builds a layout; then the visibility the window's
 * code gives (bindings, a list's `show`) applied and each list re-arranged, as code that hides and
 * shows list items does (`autoArrangeItems` off and on again).
 */
export const buildTemplateWindows = (elements: readonly TemplateElement[], input: TemplateLayoutInput): Map<TemplateElement, LayoutWindow> => {
    const windows = new Map<TemplateElement, LayoutWindow>();

    const windowOf = (element: TemplateElement) => windows.get(element);
    // A scope - the template, or a clone - built with its own windows, set up by its code, and only
    // then given its clones, each a scope in turn: the order a window's code makes them in. A clone
    // going into a list or grid is set up before the list takes it, as code builds an item, sizes it
    // and then adds it (`createColorContainer` then `addGridItem`): a grid sizes its columns by the
    // items it is given. A view attached to a container (`attachWidgetView`) is added first and then
    // sized against it.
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
 * The lists (`ItemListController`, `ItemGridController`, `SelectorListController`): they place
 * their items themselves, one after another down or along, or in rows - not at the items' own x/y.
 * `arranged` ones are placed by the window model; the others the renderer flows.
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
 * A window's rect in its parent element's: the windows between them that are no element of the
 * template - a list's container, a grid's columns - added in, but not a frame's content area, which
 * the `Frame` component places its children in itself.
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
 * What a window's code does once its layout is built (after `buildFromXML`): moves and sizes windows by
 * what it measures - a menu's arrow put after its label's text (`label.textWidth`) - through each
 * window's `setRectangle`, so its events run as the client's would. `windowOf` is an element's window.
 */
export type TemplateArrange = (windowOf: (element: TemplateElement) => LayoutWindow | undefined) => void;

/**
 * Every element's rect, by element: an arranged list's items in its content, a frame's children in
 * its content area. With `size`, each root window is then resized to it - the window's code setting
 * its size, or the user dragging its scaler - and its children follow by their relative scale.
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
        const rect = rectInParentElement(window);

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

    // Clipping (`WindowController.clipping`, true unless the layout says otherwise) cuts what reaches
    // outside a window - an avatar menu row's 143 x 35 button in its 137 x 26 row. It cuts only what is
    // drawn into the window's own graphic context: its children with `use_parent_graphic_context`
    // (`WindowRenderer`'s clip walks up the parents only while each draws into its parent's). A child
    // with a context of its own is a display object over the parent's, which the parent's mask does
    // not reach - the VIP page's `hccenter_link` rises 13px out of its 17px container. Marked only
    // where something is cut, so the renderer masks no window it need not. A frame's and a bubble's
    // children are in their content area, which their components place and clip. A child that does not
    // clip lets its own children past it, up to the first window above that does: a forum message's
    // figure, 130 tall in its 100 tall `avatar_image`, is cut at the `msg_container` round that.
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
