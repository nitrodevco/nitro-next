/** What the template layout takes and gives: its input, and the rects it settles on. */
import type { TemplateElement } from '../templateData';
import type { LayoutWindow } from './LayoutWindow';

export interface TemplateRect {
    x: number;
    y: number;
    width: number;
    height: number;
    /** The window clips its children (`clipping`, true by default) and one reaches outside it: the renderer masks it. */
    clip?: boolean;
    /** A scrollable list's or grid's parts, which the renderer scrolls its items in. */
    scroll?: TemplateScroll;
    /**
     * The items' extent of a list a standalone scrollbar scrolls (`linkTemplateScrollbars`),
     * scrolled within the list's own rect.
     */
    scrollContent?: { width: number; height: number };
    /** Hidden by its window's code as it laid the window out (`LayoutWindow.visible`), over its binding. */
    hidden?: boolean;
    /** A text's font size as its code set it once the window was built (`LayoutWindow.setFontSize`). */
    fontSize?: number;
}

/**
 * A scrollable window's parts as its window layout placed them, in its own coordinates: the inner list
 * its items scroll in, the scrollbar while it shows, and the items' extent - the list's content.
 */
export interface TemplateScroll {
    viewport: { x: number; y: number; width: number; height: number };
    scrollbar?: { x: number; y: number; width: number; height: number; style?: string };
    content: { width: number; height: number };
}

/** A text field's size as Flash lays it out: `TextField.width` / `height`, gutters included. */
export interface TemplateTextSize {
    width: number;
    height: number;
    /** `TextField.textWidth`: the text alone, without the gutters. */
    textWidth?: number;
    /** `TextField.textHeight`: the text's lines alone, without the gutters. */
    textHeight?: number;
}

export interface TemplateLayoutInput {
    /** The text an element shows: its bound or layout caption, texts resolved. */
    captionOf: (element: TemplateElement) => string;
    /**
     * The layout caption an element is built with when its code sets the caption only after the
     * build (`TemplateBinding.setCaptionAfterBuild`), so the change reaches its parents as a later
     * resize would.
     */
    builtCaptionOf?: (element: TemplateElement) => string | undefined;
    /**
     * The size of `text`'s field in `element`'s style. `wrapWidth` is the field's width when it
     * wraps, `fontSize` the size its code set.
     */
    measure: (element: TemplateElement, text: string, wrapWidth: number | undefined, fontSize?: number) => TemplateTextSize | undefined;
    /** Whether the element shows: its binding or list `show` over the layout's `visible`. */
    visibleOf?: (element: TemplateElement) => boolean;
    /** A composite window's window layout (`Template.skins`, by `<type>:<style>` - `templateSkinKey`); without one it is laid out as its plain kind. */
    skinOf?: (element: TemplateElement) => { width: number; height: number; elements: TemplateElement[] } | undefined;
    /** The lists a standalone scrollbar scrolls, whose rects carry `scrollContent`. */
    scrollTargets?: ReadonlySet<TemplateElement>;
    /**
     * What a clone's code does once the clone is built and before its own clones are added; run as
     * each clone is made.
     */
    setupOf?: (element: TemplateElement) => ((windowOf: (element: TemplateElement) => LayoutWindow | undefined) => void) | undefined;
    /** An item list's `IItemListWindow.spacing` as its code sets it, over the layout's `spacing`. */
    spacingOf?: (element: TemplateElement) => number | undefined;
    /** An item grid's `IItemGridWindow.verticalSpacing` as its code sets it: the gap between its rows. */
    verticalSpacingOf?: (element: TemplateElement) => number | undefined;
    /** A scrollable list's `IScrollableListWindow.autoHideScrollBar`: `false` keeps its scrollbar while its items fit. */
    autoHideScrollBarOf?: (element: TemplateElement) => boolean;
    /**
     * A button's window layout (`habbo_window_layout_button*`). Without one the button keeps its
     * layout rect.
     */
    buttonLabelOf?: (element: TemplateElement) => TemplateButtonLabel | undefined;
    /** A bitmap window's bitmap size, once it is loaded; `undefined` while it is not. */
    bitmapSizeOf?: (element: TemplateElement) => { width: number; height: number } | undefined;
    /** A bitmap its code sizes to its bitmap (a binding's `fitToBitmap`), as `fit_size_to_contents` does. */
    fitsToBitmapOf?: (element: TemplateElement) => boolean;
}

/** A button's `_BTN_TEXT` label as its window layout gives it, in a layout of `width` x `height`. */
export interface TemplateButtonLabel {
    width: number;
    height: number;
    textStyle: string;
    margins: { left: number; top: number; right: number; bottom: number };
    /**
     * The label's size before any caption (an empty field and its margins). `undefined` while the
     * style's face has no metrics, and the label is made at the layout's size.
     */
    empty?: { width: number; height: number };
}

/** A window layout a composite window is built from - `Template` as the publisher gives it. */
export interface SkinTemplate {
    width: number;
    height: number;
    elements: TemplateElement[];
}

/**
 * Makes an element's window by its type (`createLayoutWindow`), so composite windows can build their
 * window layout's parts.
 */
export type CreateLayoutWindow = (element: TemplateElement, rect: TemplateRect, param: number, parent: LayoutWindow | undefined, input: TemplateLayoutInput) => LayoutWindow;
