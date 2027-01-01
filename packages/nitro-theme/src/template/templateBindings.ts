/**
 * What a window's code does to its template's named elements, passed to `TemplateView` by element
 * name (Flash's `findChildByName`).
 */
import type { FederatedPointerEvent } from 'pixi.js';
import type { ReactNode } from 'react';

import type { DragPoint } from '../drag/useDragTarget';
import type { EtchingPosition, FlashTextStyleSheet } from '../font/flash-text';
import { isDoubleClick } from '../utils/clickCount';
import type { PivotPoint } from '../utils/flashBitmap';
import type { SpriteFrame } from '../utils/spriteFrame';
import type { TextStyleKey } from '../utils/textStyles';
import type { Template, TemplateElement } from './templateData';
import type { LayoutWindow, TemplateRect } from './templateLayout';
import { noteTemplatePart, noteTemplatePrototype } from './templateParts';
import type { TemplateContext } from './templatePatch';

/** A header's button as its window's code reaches it: shown or hidden, and its click. */
export interface TemplateHeaderButton {
    visible?: boolean;
    onPointerTap?: () => void;
}

/**
 * The buttons of `habbo_window_layout_header_3`, by name, and the binding field each goes to on the
 * `header` element, which is drawn with its buttons rather than from elements.
 */
type HeaderButtonField = 'headerClose' | 'headerHelp';
const HEADER_BUTTONS: Record<string, HeaderButtonField> = { header_button_close: 'headerClose', header_button_help: 'headerHelp' };
const HEADER_BUTTON_FIELDS = [ 'headerClose', 'headerHelp' ] as const;

const sameTemplateRect = (a: TemplateRect | undefined, b: TemplateRect | undefined) => a === b
    || (!!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height && a.clip === b.clip && a.hidden === b.hidden && a.fontSize === b.fontSize
        && JSON.stringify(a.scroll) === JSON.stringify(b.scroll)
        && a.scrollContent?.width === b.scrollContent?.width && a.scrollContent?.height === b.scrollContent?.height);

export interface TemplateBinding {
    /** Over the layout's `visible`. */
    visible?: boolean;
    /** Over the layout's caption; a `${key}` in it is still read through the texts. */
    caption?: string;
    /**
     * A text's `htmlText`, over its caption: drawn and sized as markup whatever the window's type,
     * and never read as a text key.
     */
    htmlText?: string;
    /** A markup text's `styleSheet` (`parseFlashStyleSheet`); keep the same object while unchanged. */
    styleSheet?: FlashTextStyleSheet;
    /**
     * Builds the window with its layout caption and sets `caption` afterwards, as code that finds
     * the text after `buildFromXML` does, so the text's resize reaches its parent (a border
     * following its text). A `bound_to_parent` list item needs it too: built with its caption, it is
     * placed in a container too short for it and kept inside, over the earlier items.
     */
    setCaptionAfterBuild?: boolean;
    /** Over the layout's `tool_tip_caption`. */
    tooltip?: string;
    /** In ms, how long the pointer rests before the tooltip shows. */
    tooltipDelay?: number;
    /**
     * A text's colour (`0xRRGGBB`) over its `text_color`; otherwise `IWindow.color`, which is
     * `0xAARRGGBB`: a window filling its background takes alpha from the top byte, so pass `0xFF` in
     * front or it draws nothing.
     */
    color?: number;
    /** A bitmap's asset, over `asset_uri`; a `badge_image` widget's badge, as its image's url. */
    asset?: string;
    /**
     * Cuts the bitmap's image to this rect, as code that `copyPixels` part of an asset does; drawn
     * by the window's own vars.
     */
    frame?: SpriteFrame;
    /**
     * Sizes a bitmap to the image its code gives it (`width = bitmap.width`), as
     * `fit_size_to_contents` does.
     */
    fitToBitmap?: boolean;
    /** A plain window fills its rect with its colour. */
    background?: boolean;
    /** A shape's `stroke_color`, `0xAARRGGBB`, over its layout's. */
    strokeColor?: number;
    /** A bitmap's `pivotPoint`, over its `pivot_point`. */
    pivot?: PivotPoint;
    /** A bubble's pointer side (`IBubbleWindow.direction`), over its `direction` var. */
    direction?: 'up' | 'down' | 'left' | 'right';
    /** A bitmap's `rotation` in degrees, over its `rotation` var. */
    rotation?: number;
    /** Both of a bitmap's `zoomX` and `zoomY`, over `zoom_x` / `zoom_y`. */
    zoom?: number;
    /** A bitmap's `greyscale`, over its layout's; a `badge_image` widget's `greyscale`. */
    greyscale?: boolean;
    /** Over the layout's `style` (`IWindow.style`) - an icon's icon-set style. */
    style?: string;
    /** `IWindow.blend` over the layout's, fading the children too, where the layout's own blend may not. */
    alpha?: number;
    /**
     * `IWindow.blend` drawn as the layout's own is: a window in its parent's graphic context fades
     * only its face, not its children.
     */
    blend?: number;
    disabled?: boolean;
    /**
     * `Util.disableSection(window, true)`: disables the window and everything in it, each leaf (and
     * a border or background) at half blend. A button is disabled but not faded; a `DO_NOT_DISABLE`
     * window and its contents are left alone. A container button's arrows fade with it.
     */
    disableSection?: boolean;
    /** A tab button's or a checkbox's `ISelectableWindow.select()` / `unselect()`. */
    selected?: boolean;
    /** Held pressed by its code whatever the pointer does (`InteractiveController.state` `0x10`). */
    pressed?: boolean;
    /**
     * A button's `_BTN_TEXT` as its code dresses it, over the button's `text_style` and skin.
     * `labelColor` is also a frame's title colour.
     */
    labelStyle?: TextStyleKey;
    labelColor?: number;
    labelVisible?: boolean;
    /** A frame's `helpPage` as its code sets it, over the layout's `help_page` var: a page shows the help button. */
    helpPage?: string;
    /**
     * A template's own `header` window's buttons (a captioned container's header, not a frame's),
     * bound by their `habbo_window_layout_header_3` names: whether each shows, and its click.
     */
    headerClose?: TemplateHeaderButton;
    headerHelp?: TemplateHeaderButton;
    /** `WME_CLICK`; the event's `currentTarget` is the element's window (`getGlobalRectangle`). */
    onPointerTap?: (event: FederatedPointerEvent) => void;
    /**
     * A click on the glyphs of an `<a href>` in markup text, with the link (an `event:` link without
     * its prefix).
     */
    onLink?: (link: string) => void;
    /** The OS's double click (`isDoubleClick`). Both clicks still fire `onPointerTap`, as in Flash. */
    onDoubleClick?: (event: FederatedPointerEvent) => void;
    /** `WME_OVER` / `WME_OUT` on the element. */
    onPointerOver?: (event: FederatedPointerEvent) => void;
    onPointerOut?: (event: FederatedPointerEvent) => void;
    /** `WME_MOVE`: the pointer moving over the element or one of its children. */
    onPointerMove?: (event: FederatedPointerEvent) => void;
    /** `WME_DOWN` / `WME_UP` on the element. */
    onPointerDown?: (event: FederatedPointerEvent) => void;
    onPointerUp?: (event: FederatedPointerEvent) => void;
    /** An input's text as typed (`WE_CHANGE`); its `caption` is the text it holds. */
    onChange?: (text: string) => void;
    /** An input's Enter (`WKE_KEY_UP` with key code 13). */
    onEnter?: () => void;
    /** A key pressed in an input (`WKE_KEY_DOWN`), by its `KeyboardEvent.key` (`'Escape'`). */
    onKeyDown?: (key: string) => void;
    /** An input losing the focus - a click outside it (`WME_CLICK_AWAY`). */
    onBlur?: () => void;
    /**
     * An input's focus held by code: focused exactly while true, the user's own when undefined, so
     * code setting it follows `onFocus` / `onBlur`.
     */
    focused?: boolean;
    /** Selects the range once for each new `request` (the pet rename dialog preselects the name). */
    selectRange?: { begin: number; end: number; request: number };
    /** An input's `ITextFieldWindow.restrict`: the characters it takes (`'0-9'`). */
    restrict?: string;
    /** An input's `ITextFieldWindow.maxChars`, over the layout's `max_chars`; 0 for no limit. */
    maxChars?: number;
    /** An input's `TextField.tabEnabled`: `false` for one Tab passes over. */
    tabEnabled?: boolean;
    /**
     * `wordWrap` over `word_wrap`, for code that wraps a field only once its text is wider than it
     * can grow.
     */
    wordWrap?: boolean;
    /**
     * `0xRRGGBB`: a text field's `backgroundColor` (`IWindow.color` on a text or input). It fills
     * the field with or without a layout `background`.
     */
    backgroundColor?: number;
    /** An item list's `spacing` between its items, over the layout's (`IItemListWindow.spacing`). */
    spacing?: number;
    /** An item grid's `verticalSpacing` between its rows, over its `spacing` (`IItemGridWindow.verticalSpacing`). */
    verticalSpacing?: number;
    /**
     * A scrollable list's `autoHideScrollBar`: `false` keeps its scrollbar, disabled, while its items
     * fit. On a layout's own scrollbar, `true` hides it while it is disabled.
     */
    autoHideScrollBar?: boolean;
    /** A layout's own scrollbar: the `color` its code sets on `slider_track` and `slider_bar`. */
    scrollBarColors?: { track: number; bar: number };
    /** The `style` of a scrollable list's own scrollbar, over its layout's. */
    scrollBarStyle?: string;
    /**
     * A scrollable list's vertical scroll, 0 (top) to 1 (bottom). Applied on each change, once the
     * list has laid out the items bound with it.
     */
    scrollV?: number;
    /**
     * The horizontal scroll, 0 to 1, of a list a layout's own horizontal scrollbar scrolls. Applied
     * as `scrollV` is.
     */
    scrollH?: number;
    /**
     * Scrolls a list to its end whenever this changes, once its items are laid out (`scrollV = 1`
     * after each appended item).
     */
    scrollEndKey?: unknown;
    /** Scrolls a list back to its start whenever this changes (`scrollV = 0` on each refill). */
    scrollResetKey?: unknown;
    /** A list scrolled to its top (its `_CONTAINER` moved there), for paging in older entries. */
    onReachStart?: () => void;
    /** A scrollable list's content scrolled (`WE_SCROLL` on its `scrollableWindow`); not for where it starts. */
    onScroll?: () => void;
    /** An input taking the focus (`WE_FOCUSED`). */
    onFocus?: () => void;
    /** A text's etching colour (`ITextWindow.etchingColor`), `0xAARRGGBB`; 0 for none. */
    etchingColor?: number;
    /** A text's `ITextWindow.etchingPosition`, the side its etching falls on, over its layout's. */
    etchingPosition?: EtchingPosition;
    /** An input's `ITextFieldWindow.italic`. */
    italic?: boolean;
    /** A text's `defaultTextFormat.align`, over what its `auto_size` gives it. */
    textAlign?: 'left' | 'center' | 'right';
    /** A text's `ITextWindow.bold`, over its layout's. */
    bold?: boolean;
    /** A text's `ITextWindow.underline`, over its layout's. */
    underline?: boolean;
    /**
     * Cuts the text with the friend bar's `TextCropper.crop`: `...` near the right edge when the
     * first line is too wide.
     */
    crop?: boolean;
    /** A drop menu's entries (`IDropMenuWindow.populate`), shown in it as its caption is. */
    options?: readonly string[];
    /** A drop menu's `selection`: the index of the entry it shows. */
    selection?: number;
    /** A drop menu's entry picked (`WE_SELECTED`). */
    onSelect?: (index: number) => void;
    /** A drop menu's `openMenu()`: a new value opens its list, as its code opens it. */
    openRequest?: number;
    /** The list items that show, by name; all others are hidden. */
    show?: readonly string[];
    /** Windows the code adds (`addChild`), placed by their own `x`/`y` over its own children. */
    children?: ReactNode;
    /**
     * A frame's: what code adds to its title bar, placed against the header's top left, so the
     * content area's crop does not cut it. Drawn after a window's own `headerChildren`.
     */
    headerChildren?: ReactNode;
    /**
     * Replaces its children with clones (`destroyListItems`, then `addListItem`), so a list arranges
     * and sizes them. See `TemplateItem`.
     */
    items?: readonly TemplateItem[];
    /**
     * While hidden, still built (drawn invisible) so what the code put in it stays, as Flash keeps a
     * hidden window. For a window outside a list's flow.
     */
    keepMounted?: boolean;
    /**
     * A drag target its code puts back once dropped: at release the move goes and the layout places
     * it (a slider's button, set by its value).
     */
    dropToLayout?: boolean;
    /**
     * A drag target docked in an auto-arranging list, by the list's direction: the list puts it back
     * on its axis after every move.
     */
    arrangedIn?: 'vertical' | 'horizontal';
    /**
     * A drag target's offset from its layout place, held by the code so both a drag (`onMoved`) and
     * its own slide write it.
     */
    moved?: DragPoint;
    onMoved?: (moved: DragPoint) => void;
    /** Clones added after its own children, laid out with them by their own rects and `arrange`. */
    added?: readonly TemplateItem[];
}

/** The windows of a laid-out template, found as bindings find elements (a name, or a `/` path). */
export interface TemplateWindows {
    find: (key: string) => LayoutWindow | undefined;
    /** The window itself: the template's root, or the clone. */
    root: () => LayoutWindow | undefined;
}

/** One clone a window's code adds to a list. */
export interface TemplateItem {
    /** Which item it is, unique in its list: the clone keeps its identity while its key does. */
    key: string;
    /**
     * The prototype: an element of this template by name or `/` path (first match), another
     * template's root, or a window of another template.
     */
    from: string | Template | TemplateElement;
    /** What the code sets on the clone, by names found inside it (`clone.findChildByName`). */
    bindings?: TemplateBindings;
    /** What the code sizes and moves on the clone once it is laid out, found inside it. */
    arrange?: (windows: TemplateWindows) => void;
    /**
     * Added with `addListItem` (after the last item, only lengthening the container) rather than
     * `addListItemAt`, which re-arranges the whole list and stretches items that follow its width.
     */
    append?: boolean;
    /**
     * Not Flash's: flat read-only values about this clone for extensions, laid over the window's
     * context for item bindings and the source template's bindings.
     */
    context?: TemplateContext;
}

/** Not Flash's: which clone of its list an extension's item binding is drawing (`api.templates.bind`'s `items`). */
export interface TemplateItemContext {
    /** The item's `key`. */
    key: string;
    /** Its place in the list's items (or among those added after its own children), from 0. */
    index: number;
    /** The name of the window that holds it, `''` for an unnamed one. */
    list: string;
}

/**
 * The bindings a clone is drawn with, given the item the window's code made, which clone it is and
 * the prototype it was made from: the code's own (`item.bindings`) with an extension's laid over them.
 */
export type TemplateItemBindings = (item: TemplateItem, at: TemplateItemContext, prototype: TemplateElement) => TemplateBindings | undefined;

/**
 * Bindings by element name, or a `/` path of names for a lookup scoped to a parent (`'panel/name'`).
 * A `#TAG` part finds by tag (`#bg` finds the `#bg` role tag too). `''` is the window itself: the
 * template's root, or a clone.
 */
export type TemplateBindings = Record<string, TemplateBinding>;

/** The direct children first, then each child's subtree in turn; the first match wins. */
export const findTemplateChild = (children: readonly TemplateElement[], name: string): TemplateElement | undefined => findTemplateChildWhere(children, child => child.name === name);

/** `findChildByTag`: the first element, in `findChildByName`'s order, carrying the tag. */
const findTemplateChildByTag = (children: readonly TemplateElement[], tag: string): TemplateElement | undefined => findTemplateChildWhere(children, child => !!child.tags?.includes(tag));

const findTemplateChildWhere = (children: readonly TemplateElement[], test: (child: TemplateElement) => boolean): TemplateElement | undefined => {
    const direct = children.find(test);

    if (direct) return direct;

    for (const child of children) {
        const found = findTemplateChildWhere(child.children, test);

        if (found) return found;
    }

    return undefined;
};

/**
 * A binding key's element. Each `/` part is looked up in the last one's children: by name, `#TAG` by
 * tag, `@N` as the N-th child (for unnamed items reached by position). A leading `@N` is the first
 * root's N-th child; `''` the first root.
 */
const findByKey = (elements: readonly TemplateElement[], key: string): TemplateElement | undefined => {
    if (key === '') return elements[0];

    let scope: readonly TemplateElement[] = elements;
    let found: TemplateElement | undefined;

    if (key.startsWith('@')) {
        found = elements[0];
        scope = found?.children ?? [];
    }

    for (const name of key.split('/')) {
        if (name.startsWith('#')) found = findTemplateChildByTag(scope, name.slice(1)) ?? findTemplateChildByTag(scope, name);
        else if (name.startsWith('@') && (found !== undefined)) found = scope[Number(name.slice(1))];
        // A header's button is not an element: it resolves to the `header` window holding it.
        else found = findTemplateChild(scope, name) ?? (HEADER_BUTTONS[name] ? findTemplateChildWhere(scope, child => child.tag === 'header') : undefined);

        if (!found) return undefined;

        scope = found.children;
    }

    return found;
};

/**
 * Each key's element, and the keys that name none. It depends only on the template and keys, so a
 * caller memoises on the key set and a changed caption walks no tree.
 */
export const resolveTemplateNames = (elements: readonly TemplateElement[], keys: readonly string[]) => {
    const targets = new Map<string, TemplateElement>();
    const missing: string[] = [];

    for (const key of keys) {
        const found = findByKey(elements, key);

        if (found) targets.set(key, found);
        else missing.push(key);
    }

    return { targets, missing };
};

/** A template with its clones made (`TemplateExpander.expand`). */
export interface TemplateExpansion {
    /** The elements with every bound list's children replaced by its clones. */
    elements: TemplateElement[];
    /** Every binding by its element, the clones' included. */
    byElement: Map<TemplateElement, TemplateBinding>;
    /** The keys that name nothing, a clone's prefixed with its path. */
    missing: string[];
    /** Each clone's `arrange` and the clone it finds in, a parent's before its children's. */
    arranges: { scope: TemplateElement; arrange: (windows: TemplateWindows) => void }[];
    /**
     * The window layouts (`Template.skins`) of the templates clones were made from - a catalogue
     * widget's view built into its page - which the page's own template need not carry.
     */
    skins: Record<string, Template>;
}

interface ExpandedNode {
    source: TemplateElement;
    children: TemplateElement[];
    itemKey: string | undefined;
    appended: boolean;
    node: TemplateElement;
}

/** `ButtonController`, the `IButtonWindow` `Util.disableSection` disables without fading or entering. */
const SECTION_BUTTONS = new Set([ 'button', 'button_thick', 'button_group_left', 'button_group_center', 'button_group_right' ]);
/** The containers `disableSection` enters without fading them; a border and a background fade too. */
const SECTION_CONTAINERS = new Set([
    'container',
    'region',
    'frame',
    'header',
    'itemlist',
    'itemlist_vertical',
    'itemlist_horizontal',
    'scrollable_itemlist',
    'scrollable_itemlist_vertical',
    'scrollable_itemlist_horizontal',
    'itemgrid',
    'itemgrid_vertical',
    'itemgrid_horizontal',
    'scrollable_itemgrid_vertical',
    'scrollable_itemgrid_horizontal',
    'selector',
    'selector_list',
    'tab_selector',
    'tab_context',
    'widget',
]);

/**
 * `disableSection` on one window: disabled and at half its blend, unless it is a container (which
 * only passes it on), a button or an `#icon`. A container button keeps its own `disableSection`,
 * which fades what it holds.
 */
const sectionBinding = (element: TemplateElement, binding: TemplateBinding): TemplateBinding => {
    if (element.tag === 'container_button') return { ...binding, disableSection: true };

    const fades = (element.tag === 'border') || (element.tag === 'background')
        || (!SECTION_BUTTONS.has(element.tag) && !SECTION_CONTAINERS.has(element.tag) && !element.tags?.includes('#icon'));

    return { ...binding, disabled: true, ...(fades && { blend: (binding.blend ?? element.blend ?? 1) / 2 }) };
};

/** Whether `disableSection` reaches into the window's children: not a button's, nor a container button's (whose binding fades them). */
const sectionEnters = (element: TemplateElement) => !SECTION_BUTTONS.has(element.tag) && (element.tag !== 'container_button');

const sameElements = (a: readonly TemplateElement[], b: readonly TemplateElement[]) => a.length === b.length && a.every((element, index) => element === b[index]);

/**
 * Makes a template's clones and resolves bindings within each. Elements stay the same object while
 * source, key and children do, so memoised views and binding state survive; uncloned template
 * elements are returned as they are.
 */
export class TemplateExpander {
    private _cache = new Map<string, ExpandedNode>();
    private _next = new Map<string, ExpandedNode>();
    private _roots: TemplateElement[] = [];
    private _itemBindings: TemplateItemBindings | undefined;

    /** `itemBindings`: what each clone is drawn with instead of its item's own `bindings` (extensions' item bindings over them). */
    public expand(elements: readonly TemplateElement[], bindings: TemplateBindings | undefined, itemBindings?: TemplateItemBindings): TemplateExpansion {
        const expansion: TemplateExpansion = { elements: [], byElement: new Map(), missing: [], arranges: [], skins: {} };

        this._next = new Map();
        this._itemBindings = itemBindings;

        const roots = this.scope(elements, bindings, '', false, undefined, elements, expansion);

        this._cache = this._next;
        this._roots = sameElements(roots, this._roots) ? this._roots : roots;
        expansion.elements = this._roots;

        return expansion;
    }

    /**
     * One scope (the template or a clone): a bound list's children are its items' clones, each its
     * own scope. A clone's elements are all new (`fresh`), as `clone()` copies the window.
     */
    private scope(sources: readonly TemplateElement[], bindings: TemplateBindings | undefined, path: string, fresh: boolean, itemKey: string | undefined, prototypes: readonly TemplateElement[], expansion: TemplateExpansion, appended = false, disabledSection = false): TemplateElement[] {
        const { targets, missing } = resolveTemplateNames(sources, Object.keys(bindings ?? {}));
        const bound = bindElements(targets, bindings);

        for (const key of missing) expansion.missing.push(path ? `${path}: ${key}` : key);

        /** `inSection`: a window round it is a `disableSection` one, which reaches every window it holds. */
        const build = (source: TemplateElement, nodePath: string, key: string | undefined, append = false, inSection = disabledSection): TemplateElement => {
            const { items, added, ...own } = bound.get(source) ?? {};
            const section = (inSection || !!own.disableSection) && !source.tags?.includes('DO_NOT_DISABLE');
            const binding = section ? sectionBinding(source, own) : own;
            const childSection = section && sectionEnters(source);
            const clone = (item: TemplateItem, index: number): TemplateElement[] => {
                const prototype = typeof item.from === 'string' ? findByKey(prototypes, item.from) : 'tag' in item.from ? item.from : item.from.elements[0];

                if (!prototype) {
                    expansion.missing.push(`${nodePath}#${item.key}: ${typeof item.from === 'string' ? item.from : (item.from.name ?? '')}`);

                    return [];
                }

                if (typeof item.from !== 'string' && !('tag' in item.from) && item.from.skins) Object.assign(expansion.skins, item.from.skins);

                const entry = item.arrange ? { scope: prototype, arrange: item.arrange } : undefined;

                if (entry) expansion.arranges.push(entry);

                const itemBindings = this._itemBindings ? this._itemBindings(item, { key: item.key, index, list: source.name ?? '' }, prototype) : item.bindings;
                const [ made ] = this.scope([ prototype ], itemBindings, `${nodePath}#${item.key}`, true, item.key, prototypes, expansion, !!item.append, childSection);

                if (entry) entry.scope = made;

                if (typeof item.from === 'string') noteTemplatePrototype(made, item.from);
                else if (!('tag' in item.from)) noteTemplatePart(made, item.from);

                return [ made ];
            };
            const children = items
                ? items.flatMap(clone)
                : source.children.map((child, index) => build(child, `${nodePath}/${index}`, undefined, false, childSection));

            if (added) children.push(...added.flatMap(clone));
            const node = this.node(nodePath, source, children, fresh, key, append);

            if (bound.has(source) || section) expansion.byElement.set(node, binding);

            return node;
        };

        return sources.map((source, index) => build(source, `${path}/${index}`, itemKey, appended));
    }

    private node(path: string, source: TemplateElement, children: TemplateElement[], fresh: boolean, itemKey: string | undefined, appended: boolean): TemplateElement {
        if (!fresh && sameElements(children, source.children)) return source;

        const cached = this._cache.get(path);
        const node = cached && cached.source === source && cached.itemKey === itemKey && cached.appended === appended && sameElements(cached.children, children)
            ? cached.node
            : { ...source, children, ...(itemKey !== undefined && { itemKey }), ...(appended && { appended }) };

        this._next.set(path, { source, children, itemKey, appended, node });

        return node;
    }
}

/** The bindings by element, from keys already resolved; two keys naming one element are merged. */
export const bindElements = (targets: ReadonlyMap<string, TemplateElement>, bindings: TemplateBindings | undefined) => {
    const byElement = new Map<TemplateElement, TemplateBinding>();

    for (const [ key, binding ] of Object.entries(bindings ?? {})) {
        const element = targets.get(key);

        if (!element) continue;

        // A header's button, bound on the header: its own field, not merged into the header's binding.
        const headerButton = (element.tag === 'header') ? HEADER_BUTTONS[key.split('/').pop() ?? ''] : undefined;

        byElement.set(element, headerButton ? { ...byElement.get(element), [headerButton]: binding } : { ...byElement.get(element), ...binding });
    }

    return byElement;
};

/** The handlers a binding carries: each is handed to the element as one stable function that calls the latest. */
const HANDLERS = [ 'onPointerTap', 'onDoubleClick', 'onPointerOver', 'onPointerOut', 'onPointerMove', 'onPointerDown', 'onPointerUp', 'onChange', 'onEnter', 'onKeyDown', 'onBlur', 'onFocus', 'onSelect', 'onLink', 'onReachStart', 'onScroll', 'onMoved' ] as const;

type TemplateHandler = typeof HANDLERS[number];

/**
 * Whether two bindings draw the same: every value equal, `show` by its names, a handler only by
 * whether there is one - the store hands elements a stable handler that calls the latest.
 */
const sameHeaderButton = (a: TemplateHeaderButton | undefined, b: TemplateHeaderButton | undefined): boolean => (a === b) || (!!a && !!b && (a.visible === b.visible) && (!a.onPointerTap === !b.onPointerTap));

export const sameTemplateBinding = (a: TemplateBinding | undefined, b: TemplateBinding | undefined): boolean => {
    if (a === b) return true;
    if (!a || !b) return false;

    return a.visible === b.visible
        && a.caption === b.caption
        && a.htmlText === b.htmlText
        && a.styleSheet === b.styleSheet
        && a.setCaptionAfterBuild === b.setCaptionAfterBuild
        && a.tooltip === b.tooltip
        && a.tooltipDelay === b.tooltipDelay
        && a.asset === b.asset
        && a.greyscale === b.greyscale
        && a.style === b.style
        && a.alpha === b.alpha
        && a.blend === b.blend
        && a.color === b.color
        && a.disabled === b.disabled
        && a.disableSection === b.disableSection
        && a.selected === b.selected
        && a.pressed === b.pressed
        && a.labelStyle === b.labelStyle
        && a.labelColor === b.labelColor
        && a.labelVisible === b.labelVisible
        && a.helpPage === b.helpPage
        && sameHeaderButton(a.headerClose, b.headerClose)
        && sameHeaderButton(a.headerHelp, b.headerHelp)
        && a.autoHideScrollBar === b.autoHideScrollBar
        && a.scrollV === b.scrollV
        && a.scrollH === b.scrollH
        && a.scrollEndKey === b.scrollEndKey
        && a.scrollResetKey === b.scrollResetKey
        && a.spacing === b.spacing
        && a.verticalSpacing === b.verticalSpacing
        && a.italic === b.italic
        && a.bold === b.bold
        && a.underline === b.underline
        && a.crop === b.crop
        && a.restrict === b.restrict
        && a.maxChars === b.maxChars
        && a.tabEnabled === b.tabEnabled
        && a.backgroundColor === b.backgroundColor
        && a.focused === b.focused
        && a.selectRange?.request === b.selectRange?.request
        && a.etchingColor === b.etchingColor
        && a.etchingPosition === b.etchingPosition
        && a.selection === b.selection
        && a.openRequest === b.openRequest
        && (a.options === b.options || (!!a.options && !!b.options && a.options.length === b.options.length && a.options.every((option, index) => option === b.options?.[index])))
        && a.children === b.children
        && a.headerChildren === b.headerChildren
        && a.keepMounted === b.keepMounted
        && a.dropToLayout === b.dropToLayout
        && a.arrangedIn === b.arrangedIn
        && a.moved?.x === b.moved?.x
        && a.moved?.y === b.moved?.y
        && a.background === b.background
        && a.pivot === b.pivot
        && a.rotation === b.rotation
        && a.zoom === b.zoom
        && a.direction === b.direction
        && HANDLERS.every(handler => !a[handler] === !b[handler])
        && (a.show === b.show || (!!a.show && !!b.show && a.show.length === b.show.length && a.show.every((name, index) => name === b.show?.[index])));
};

/** What one element of a drawn template reads: its binding, and the rect its window's rules gave it. */
export interface TemplateElementState {
    binding?: TemplateBinding;
    rect?: TemplateRect;
}

/**
 * Gives each element its own binding and rect (`useSyncExternalStore`), so a changed caption redraws
 * one text, not the template.
 *
 * `update` keeps an element's object when it draws the same, and swaps each handler for one stable
 * function calling the latest, as an inline arrow would otherwise count as a change. `commit` tells
 * the changed elements.
 */
export class TemplateBindingStore {
    private _current = new Map<TemplateElement, TemplateElementState>();
    private _latest = new Map<TemplateElement, TemplateBinding>();
    private _handlers = new Map<TemplateElement, Partial<Record<TemplateHandler | HeaderButtonField, (...args: never[]) => void>>>();
    private _listeners = new Set<() => void>();
    private _changed = false;

    public readonly subscribe = (listener: () => void) => {
        this._listeners.add(listener);

        return () => {
            this._listeners.delete(listener);
        };
    };

    public get(element: TemplateElement): TemplateElementState | undefined {
        return this._current.get(element);
    }

    public update(byElement: ReadonlyMap<TemplateElement, TemplateBinding>, rects: ReadonlyMap<TemplateElement, TemplateRect> = new Map()): void {
        const next = new Map<TemplateElement, TemplateElementState>();

        this._latest = new Map(byElement);

        for (const element of new Set([ ...byElement.keys(), ...rects.keys() ])) {
            const previous = this._current.get(element);
            const binding = byElement.get(element);
            const stableBinding = binding && (HANDLERS.some(handler => binding[handler]) || HEADER_BUTTON_FIELDS.some(field => binding[field]?.onPointerTap)) ? this.stabilise(element, binding) : binding;
            const rect = rects.get(element);
            const keptBinding = sameTemplateBinding(previous?.binding, stableBinding) ? previous?.binding : stableBinding;
            const keptRect = sameTemplateRect(previous?.rect, rect) ? previous?.rect : rect;

            next.set(element, previous && previous.binding === keptBinding && previous.rect === keptRect ? previous : { binding: keptBinding, rect: keptRect });
        }

        this._changed ||= next.size !== this._current.size || [ ...next ].some(([ element, state ]) => this._current.get(element) !== state);
        this._current = next;
    }

    /** Tells the elements to read again, when `update` changed anything since the last commit. */
    public commit(): void {
        if (!this._changed) return;

        this._changed = false;

        for (const listener of this._listeners) listener();
    }

    /** The binding with each of its handlers swapped for the element's stable one. */
    private stabilise(element: TemplateElement, binding: TemplateBinding): TemplateBinding {
        const stable = { ...binding };

        for (const handler of HANDLERS) {
            if (binding[handler]) Object.assign(stable, { [handler]: this.handlerFor(element, handler) });
        }

        // A double click is told by the element's taps, so an element that only double-clicks taps too.
        if (binding.onDoubleClick) stable.onPointerTap = this.handlerFor(element, 'onPointerTap');

        for (const field of HEADER_BUTTON_FIELDS) {
            const button = binding[field];

            if (button?.onPointerTap) stable[field] = { ...button, onPointerTap: this.headerHandlerFor(element, field) };
        }

        return stable;
    }

    private headerHandlerFor(element: TemplateElement, field: HeaderButtonField): () => void {
        let handlers = this._handlers.get(element);

        if (!handlers) {
            handlers = {};
            this._handlers.set(element, handlers);
        }

        return handlers[field] ??= () => this._latest.get(element)?.[field]?.onPointerTap?.();
    }

    private handlerFor(element: TemplateElement, kind: TemplateHandler): (...args: never[]) => void {
        let handlers = this._handlers.get(element);

        if (!handlers) {
            handlers = {};
            this._handlers.set(element, handlers);
        }

        if (kind === 'onPointerTap') return handlers[kind] ??= (event: FederatedPointerEvent) => this.tap(element, event);

        return handlers[kind] ??= (...args: never[]) => {
            const handler: ((...latest: never[]) => void) | undefined = this._latest.get(element)?.[kind];

            handler?.(...args);
        };
    }

    /** Calls the click, and the double click when the OS counts one (`click` comes before `doubleClick`). */
    private tap(element: TemplateElement, event: FederatedPointerEvent): void {
        const latest = this._latest.get(element);

        latest?.onPointerTap?.(event);

        if (isDoubleClick()) this._latest.get(element)?.onDoubleClick?.(event);
    }
}
