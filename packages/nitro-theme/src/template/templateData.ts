/**
 * A Flash window template as data: the `<layout>` XML a `WindowParser` builds, converted once where
 * it is published (`layoutToTemplate`) and drawn by `TemplateView`. Nitro Studio's template editor
 * converts the layout it is editing the same way, each time it changes.
 *
 * Kept free of imports so a build script can load it under Node as it stands.
 */

/** A `<var>` value: typed by its declared `type` when converted, the raw string otherwise. */
export type TemplateValue = string | number | boolean | TemplateValue[] | { [key: string]: TemplateValue };

/** A content area, from its window's edges (`FrameController.margins`): left, top, right, bottom. */
export type TemplateMargins = readonly [ left: number, top: number, right: number, bottom: number ];

/** What the `WindowParam` layout flags set, per axis. */
export type TemplateScale = 'fixed' | 'move' | 'stretch' | 'center';
export type TemplateAlignH = 'left' | 'right' | 'center';
export type TemplateAlignV = 'top' | 'bottom' | 'middle';

/**
 * An element's `params` - the attribute's bits and every `<param name>` child ORed together, as
 * `WindowParser` does - split by what each part decides. Absent parts are Flash's defaults.
 */
export interface TemplateParams {
    /** The input bits: `input` (1), `routeToParent` (1 << 1), `observeParent`, `internal`, the drag and scale triggers and targets. */
    events?: string[];
    /** `use_parent_graphic_context` (1 << 4). */
    parentGraphics?: boolean;
    /** `bound_to_parent_rect` (1 << 5). */
    boundToParent?: boolean;
    /** `relative_{horizontal,vertical}_scale_*`: how the element follows its parent's resize, per axis. */
    scale?: [ TemplateScale, TemplateScale ];
    /** `expand_to_accommodate_children` (grow only) or `resize_to_accommodate_children` (grow and shrink). */
    accommodate?: 'expand' | 'resize';
    /** `on_resize_align_*` / `on_accommodate_align_*`: the edge kept when the element changes size. */
    align?: [ TemplateAlignH, TemplateAlignV ];
    /** `reflect_{horizontal,vertical}_resize_to_parent`. */
    reflectToParent?: [ boolean, boolean ];
    /** `force_clipping` (1 << 30). */
    forceClipping?: boolean;
    /** `inherit_caption` (1 << 31). */
    inheritCaption?: boolean;
    /** Bits set that no `WindowParam` name covers alone (bit 14 without 17, ...): kept, not guessed. */
    unnamedBits?: number[];
}

/**
 * A window's outer drop shadow - the first `<DropShadowFilter>` of its `<filters>` that is not `inner`,
 * the one `GraphicContext` draws - with `WindowParser`'s defaults for what the layout leaves out.
 */
export interface TemplateDropShadow {
    distance: number;
    /** Degrees, Flash's: 45 is down and right. */
    angle: number;
    /** `0xRRGGBB`. */
    color: number;
    alpha: number;
    /** `max(blurX, blurY)`, as `GraphicContext` blurs it. */
    blur: number;
}

/** One element of a template, as its `<layout>` XML has it. */
export interface TemplateElement {
    /** The Flash window type (`container`, `text`, `button`, ...). */
    tag: string;
    name?: string;
    x: number;
    y: number;
    width: number;
    height: number;
    /** `width_min`, `width_max`, `height_min`, `height_max`; `null` where the layout sets none. */
    limits?: [ number | null, number | null, number | null, number | null ];
    /**
     * Its `style` - the theme variant: the layout's, 0 included, else its parent's
     * (`WindowParser.parseAndConstruct`), as `layoutToTemplate` and a patch leave it. An element
     * made otherwise may have none: its component's cascade picks one.
     */
    style?: string;
    /** Its layout gives it no `style`: it has its parent's, and takes the new one when a patch moves or restyles it. */
    styleInherited?: true;
    /** Its `dynamic_style` (`brightness_and_shadow_under`, ...). */
    dynamicStyle?: string;
    params?: TemplateParams;
    /** Its caption, `${key}`s unresolved. */
    caption?: string;
    /** `visible="false"`: built, and not drawn until its window's code shows it. */
    hidden?: boolean;
    /** Its `color` attribute: `0xAARRGGBB`. */
    color?: number;
    /** `background="true"`: the window fills its rect with `color`. */
    background?: boolean;
    /** Its `blend`: its opacity. */
    blend?: number;
    /** `clipping="false"`. */
    clipping?: boolean;
    /** Its `treshold` (sic): the alpha a pixel needs to take the mouse, when not the default 10. */
    mouseThreshold?: number;
    /** Its `tags` (`#icon`, `#bg`, ...). */
    tags?: string[];
    /** Its outer drop shadow, from its `<filters>`. */
    dropShadow?: TemplateDropShadow;
    /** Its `<variables>`, by key. */
    vars: Record<string, TemplateValue>;
    /** A frame's content area, from its edges (`FrameController.margins`): where its children are placed. */
    margins?: TemplateMargins;
    children: TemplateElement[];
    /** A clone's key (`TemplateItem.key`): which of its list's items it is, across renders. */
    itemKey?: string;
    /** A clone its code adds to a list with `addListItem` (`TemplateItem.append`). */
    appended?: boolean;
    /** Not Flash's: an extension's `wrap` put it round one of the template's elements (a pane of the window). */
    wraps?: boolean;
}

export interface Template {
    /** The `<layout name>`. */
    name: string;
    width: number;
    height: number;
    /** The `<window>`'s elements. */
    elements: TemplateElement[];
    /**
     * The window layouts its composite windows are built from (the element description `SkinParserUtil` parses:
     * a `scrollable_itemlist_vertical`'s `_ITEMLIST` and `_SCROLLBAR`), by `templateSkinKey` - only
     * those its elements use. The publisher, holding the window manager's library, adds them.
     */
    skins?: Record<string, Template>;
}

/** A skin's key: the window type and style it lays out (`scrollable_itemlist_vertical:0`). */
export const templateSkinKey = (tag: string, style: string | undefined) => `${tag}:${style ?? '0'}`;

const skinsUnder = new WeakMap<Template, Map<string, Template>>();

/**
 * A component's window layout as the component builds it: `WindowParser` parses it under the
 * component, so a part the layout gives no style has the component's - a style 3 tab context's
 * `_CONTENT` is a style 3 `tab_content`, not the 0 the layout read alone hands its root's
 * children. A part the layout styles keeps its style, and hands it down. The same object for the
 * same skin and style, so the layout and the view that draws it agree.
 */
export const skinUnder = (skin: Template, style: string | undefined): Template => {
    const owner = style ?? '0';
    let byStyle = skinsUnder.get(skin);

    if (!byStyle) skinsUnder.set(skin, byStyle = new Map());

    const known = byStyle.get(owner);

    if (known) return known;

    const restyle = (elements: readonly TemplateElement[], parentStyle: string): TemplateElement[] => elements.map((element) => {
        const own = (element.styleInherited || (element.style === undefined)) ? parentStyle : element.style;
        const children = restyle(element.children, own);

        return ((own === element.style) && children.every((child, index) => child === element.children[index])) ? element : { ...element, style: own, children };
    });
    const under = { ...skin, elements: restyle(skin.elements, owner) };

    byStyle.set(owner, under);

    return under;
};

/**
 * One Flash library's templates, as its bundle (named after the library) carries them: by id,
 * `<library>/<asset>` - the asset the client's code builds the window from
 * (`getAssetByName("purse_xml")` is `habbo-toolbar-com/purse_xml`).
 */
export interface TemplateLibrary {
    library: string;
    /** The client release they were read from. */
    version?: string;
    templates: Record<string, Template>;
}

/**
 * The template as its code leaves it when it colours each window by its tags right after building
 * it (`RewardTrackTheme.applyTo`: `IWindow.color` down the whole tree, before the code takes its item
 * templates out, so their clones carry the colour too). A window takes the colour of the first of the
 * map's tags it carries, in the map's order; the others keep the layout's.
 */
export const colorTemplateByTags = (template: Template, colors: Readonly<Record<string, number>>): Template => {
    const tags = Object.keys(colors);
    const recolor = (element: TemplateElement): TemplateElement => {
        const own = element.tags;
        const tag = own && tags.find(each => own.includes(each));

        return { ...element, ...(tag !== undefined && { color: colors[tag] }), children: element.children.map(recolor) };
    };

    return { ...template, elements: template.elements.map(recolor) };
};
