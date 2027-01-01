/**
 * What a wired UI style is (`WiredStyle`): every metric and colour of the Flash style class, plus
 * what its XML template (`wired_style_<name>_xml`) defines for each element.
 *
 * Here a style is plain data, and the wired kit (`views/wired-setup/kit`) draws from it, so one
 * component renders illumina, the volters and ubuntu alike.
 *
 * Colours are CSS `#rrggbb` strings. A text colour Flash leaves at 0 (no override; the volter colour
 * variants never override `softTextColor` / `redTextColor`) is `null`: the text keeps its template
 * colour. Theme variants are the Flash window `style` ids, as the theme components take them; the
 * theme falls back to its default art for an id it has no skin for.
 */
import type { DynamicStyleName, HierarchicalDropdownColors, TextStyleKey } from '#base/theme';

/** The coloured illumina themes, by the name the account's preference has. */
export type WiredThemeName = 'dark illumina' | 'midnight illumina' | 'twilight illumina' | 'forest illumina' | 'rose illumina' | 'frost illumina' | 'crimson illumina';

/** `holidays illumina` is midnight's over the holidays, never a preference. */
export type WiredStyleName = 'illumina' | WiredThemeName | 'holidays illumina' | 'volter' | 'volter_yellow' | 'volter_blue' | 'volter_green' | 'ubuntu';

/** One horizontal line of `ruler_view`, top to bottom. */
export interface WiredStyleRulerLine {
    color: string;
    alpha: number;
}

/** `text_view` / `text_bold_view` / `text_html`. */
export interface WiredStyleTextTemplate {
    textStyle: TextStyleKey;
    /** The template's `bold` variable, on top of the text style (illumina's bold is `il_regular` + bold). */
    bold: boolean;
    /** The template's `text_color`; `null` keeps the text style's own. */
    color: string | null;
    /** The one-line height of the template's text field. */
    height: number;
}

/** A bubble over the input: a border around one line of text. */
export interface WiredStyleBubbleTemplate {
    variant: string;
    color: string | null;
    textStyle: TextStyleKey;
    textColor: string | null;
}

/** `input_template` - a border (or a bare container) holding the `field` input. */
export interface WiredStyleInputTemplate {
    /** The template's width; `TextInputParam.width` replaces the field's share of it. */
    width: number;
    height: number;
    /** `Border` variant of the template, `null` for the volters' plain container. */
    borderVariant: string | null;
    /** The border's own `color`, `null` for none. */
    borderColor: string | null;
    /** The `field`'s inset inside the template. `width - field.width` is what Flash calls the extra width. */
    fieldLeft: number;
    fieldTop: number;
    fieldRight: number;
    fieldBottom: number;
    textStyle: TextStyleKey;
    textColor: string;
    /**
     * The template's own fill (`background="true"` with its `color`), or the white of the border
     * skin under the field; `null` when the template is a bare container and the panel shows
     * through (the dark volter).
     */
    backgroundColor: string | null;
    /** The field's own 1px `border_color` (the volters), `null` when the border skin frames it. */
    fieldBorderColor: string | null;
    /** The `char_limit_warn` bubble, which only the illumina templates have. */
    charLimitWarn: WiredStyleBubbleTemplate | null;
    /**
     * `warning_display` / `error_text`, the invalid-number bubble, and with it the
     * `invalidInputBackgroundColor` tint (illumina only).
     */
    warningDisplay: WiredStyleBubbleTemplate | null;
}

/** A themed control cloned as-is: its Flash `style` id and template size. */
export interface WiredStyleControlTemplate {
    variant: string;
    width: number;
    height: number;
}

/** `expand_collapse_region` with its two arrow bitmaps. */
export interface WiredStyleExpandCollapseTemplate {
    width: number;
    height: number;
    /** The region's own `y` in its template - how far it sits below the header's top. */
    offsetY: number;
    /** The arrows' `y` inside the region. */
    arrowY: number;
    /** The arrows' `color` (a tint), `null` for untinted. */
    arrowTint: string | null;
    upAsset: string;
    downAsset: string;
    /**
     * The region's fill behind the arrows, `null` for none: only `wired_style_volter` turns its
     * `background` on (`0xffff3d3d3d`, which `WindowParser`'s uint wraps to `0xff3d3d3d`).
     */
    backgroundColor: string | null;
}

/** One `iconbutton_<name>`: a container button around an `icon_set` icon. */
export interface WiredStyleIconButtonIcon {
    /** The `<icon style>` number. */
    icon: number;
    x: number;
    y: number;
}

export interface WiredStyleIconButtonTemplate {
    variant: string;
    size: number;
    iconTint: string;
    iconSize: number;
    icons: Record<'left' | 'right' | 'up' | 'down', WiredStyleIconButtonIcon>;
}

/** `button`. */
export interface WiredStyleButtonTemplate {
    variant: string;
    width: number;
    height: number;
    textStyle: TextStyleKey;
}

/** `asset_button` - a container button around one bitmap. Missing from the volter colour variants' templates; they take volter's. */
export interface WiredStyleAssetButtonTemplate {
    variant: string;
    size: number;
    assetInset: number;
    assetSize: number;
    /**
     * The template's `dynamic_style` - `button` on illumina's and the volters' `asset_button`,
     * whose bitmap is its `#icon`. Absent where the style has no `asset_button` of its own.
     */
    dynamicStyle?: DynamicStyleName;
}

/**
 * `mini_button_view`. `pressed` is a `container_button` whose state flags carry the selection;
 * `flat` is the volters' coloured region between two 2px end caps.
 */
export type WiredStyleMiniButtonTemplate =
    | { kind: 'pressed'; variant: string; size: number; iconX: number; iconY: number; iconWidth: number; iconHeight: number }
    | { kind: 'flat'; width: number; height: number; borderColor: string; fillColor: string; iconWidth: number; iconHeight: number };

/**
 * `sourcetype_selector_view`. `segmented` is the template tagged `NEW` (left, middle and right
 * container buttons with splitters); `flat` is a row of coloured regions between two end caps.
 */
export type WiredStyleSourceTypeSelectorTemplate =
    | {
        kind: 'segmented';
        height: number;
        leftVariant: string;
        middleVariant: string;
        rightVariant: string;
        leftWidth: number;
        middleWidth: number;
        rightWidth: number;
        /** The icons' `x` inside the left / middle / right button. */
        leftIconX: number;
        middleIconX: number;
        rightIconX: number;
        splitterColor: string;
        splitterShadowColor: string;
        /** `<library>/<prefix>` of the `<type>` icons, for `LayoutImage`: `habbo-window-manager-com/wired_styles_illumina_icon_source_`. */
        assetPrefix: string;
        /** The three button templates' `dynamic_style` (`button` in illumina's), each around its `#icon` `type_image`. */
        dynamicStyle?: DynamicStyleName;
    }
    | {
        kind: 'flat';
        height: number;
        optionWidth: number;
        borderColor: string;
        /** `source_options_cont`'s fill, behind the options. */
        backgroundColor: string;
        /** `<library>/<prefix>` of the `<type>` icons, for `LayoutImage`: the room events component's `icon_source_<type>`. */
        assetPrefix: string;
        /** The icon's tint - the light volters draw the white icons black. */
        iconTint: string | null;
    };

/** `slider`. */
export interface WiredStyleSliderTemplate {
    width: number;
    height: number;
    baseAsset: string;
    baseHeight: number;
    baseTint: string | null;
    buttonAsset: string;
    buttonWidth: number;
    buttonHeight: number;
    /** `slider_movement_area`'s `y`. */
    movementAreaY: number;
}

/** `frame`. */
export interface WiredStyleFrameTemplate {
    variant: string;
    width: number;
    /** The frame's `color`. */
    color: string;
    marginLeft: number;
    marginTop: number;
    marginRight: number;
    marginBottom: number;
    dropShadow: { distance: number; angle: number; alpha: number; blur: number };
}

/** `quick_menu`, the header's drop-down menu. */
export interface WiredStyleQuickMenuTemplate {
    width: number;
    outerBorderVariant: string;
    outerBorderColor: string | null;
    innerBorderVariant: string;
    innerBorderColor: string | null;
    itemHeight: number;
    /** `menu_item_template`'s hover `color`. */
    itemHoverColor: string;
    checkbox: WiredStyleControlTemplate & { x: number; y: number };
    text: WiredStyleTextTemplate & { x: number; y: number };
    spacerHeight: number;
    spacerLineColor: string;
    spacerLineInset: number;
}

/** One of the two bitmaps of the header's banner. */
export interface WiredStyleBannerBitmap {
    /** In the window manager's library, without the extension. */
    asset: string;
    alpha: number;
}

/** `wired_banner`, behind the title and header of the illumina frames. */
export interface WiredStyleBannerTemplate {
    left: WiredStyleBannerBitmap;
    right: WiredStyleBannerBitmap;
    /** The fill over the banner, and over its top three lines, which follow the frame's corners. */
    fill: { color: string; topColor: string; alpha: number };
    /** The fill lies over the left bitmap rather than under it. */
    fillOverLeft: boolean;
}

/** A plain `border` template: its Flash `style` id and `color`. */
export interface WiredStyleBorderTemplate {
    variant: string;
    color: string | null;
}

/** A rectangle of a template, as its XML gives it. */
export interface WiredStyleRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** One of the message editor toolbar's format buttons: a `container_button` around a one-letter `text`. */
export interface WiredStyleMessageEditorFormatButton extends WiredStyleRect {
    variant: string;
    label: WiredStyleRect & { caption: string };
}

/**
 * The message editor's toolbar, palette and preview. In Flash every style but illumina throws
 * "Message editor is not supported for wired style".
 */
export interface WiredStyleMessageEditorTemplate {
    toolbar: {
        width: number;
        height: number;
        /** `dynamic_style` of the four format buttons. */
        dynamicStyle: DynamicStyleName;
        bold: WiredStyleMessageEditorFormatButton;
        italic: WiredStyleMessageEditorFormatButton;
        underline: WiredStyleMessageEditorFormatButton;
        color: WiredStyleMessageEditorFormatButton;
        /** The 1px splitters after bold and italic: a dark line over a light pixel. */
        separators: number[];
        separatorColor: string;
        separatorShadowColor: string;
        /** `align_button` / `placeholder_button`. */
        buttonVariant: string;
        buttonTextStyle: TextStyleKey;
        buttonHeight: number;
        alignButton: WiredStyleRect;
        placeholderButton: WiredStyleRect;
        counter: WiredStyleRect;
        textStyle: TextStyleKey;
        textColor: string | null;
        /** The strip under the colour button's letter that shows the last colour picked, on a pale ground. */
        colorIndicator: WiredStyleRect;
        colorIndicatorGround: WiredStyleRect;
    };
    palette: {
        variant: string;
        color: string;
        padding: number;
        swatchWidth: number;
        swatchHeight: number;
        swatchVariant: string;
        spacing: number;
    };
    preview: {
        width: number;
        height: number;
        title: WiredStyleRect;
        area: WiredStyleRect;
    };
}

export interface WiredStyleTemplates {
    ruler: { height: number; lines: WiredStyleRulerLine[] };
    /** Ubuntu only; the other styles have no such template and draw `verticalSplitterColor`. */
    rulerVertical: { color: string };
    text: WiredStyleTextTemplate;
    textBold: WiredStyleTextTemplate;
    html: WiredStyleTextTemplate;
    input: WiredStyleInputTemplate;
    dropdown: WiredStyleControlTemplate;
    checkbox: WiredStyleControlTemplate;
    radioButton: WiredStyleControlTemplate;
    expandCollapse: WiredStyleExpandCollapseTemplate;
    iconButton: WiredStyleIconButtonTemplate;
    button: WiredStyleButtonTemplate;
    assetButton: WiredStyleAssetButtonTemplate;
    miniButton: WiredStyleMiniButtonTemplate;
    sourceTypeSelector: WiredStyleSourceTypeSelectorTemplate;
    slider: WiredStyleSliderTemplate;
    frame: WiredStyleFrameTemplate;
    quickMenu: WiredStyleQuickMenuTemplate;
    /** `inner_border` - `InnerBorderFramePreset`'s panel (`useInnerBorder` styles only). */
    innerBorder: WiredStyleBorderTemplate | null;
    /** Ubuntu's and illumina's templates have one; the volters get the nearest skin of their family. */
    border: WiredStyleBorderTemplate;
    /** Only ubuntu's template has one. */
    containerButton: { variant: string };
    /** The message editor's parts; only the illumina templates have them. */
    messageEditor?: WiredStyleMessageEditorTemplate;
    /** Only the illumina frames have one. */
    banner?: WiredStyleBannerTemplate;
}

interface WiredStylePickerTabColors {
    fill: string;
    shadow: string;
    blend: number;
}

/** How the variable picker and the drop-down with sub menus are coloured. */
export interface WiredStylePicker {
    borderVariant: string;
    /** A sub list's border. */
    subListVariant: string;
    borderColor: string | null;
    /** What comes before the name of the picker's own bitmaps. */
    assetPrefix: string;
    textColor: string;
    placeholderColor: string;
    arrowColor: string;
    splitterColor: string;
    /** "No variables". */
    emptyColor: string;
    /** Behind the tab buttons, `null` for nothing. */
    tabRowColor: string | null;
    tabs: { selected: WiredStylePickerTabColors; hovered: WiredStylePickerTabColors; idle: WiredStylePickerTabColors };
    rows: { text: string; hoveredText: string; hovered: string; even: string; odd: string };
}

export interface WiredStyle {
    name: WiredStyleName;
    isVolter: boolean;
    useInnerBorder: boolean;
    /** Light text on a dark frame, in the coloured illumina themes. */
    dark: boolean;
    /** The themed bitmaps' prefixes, the first that has the bitmap winning. */
    assetPrefixes: readonly string[];
    /** The variant of every scrollbar inside the dialog. */
    scrollbarVariant: string;
    picker: WiredStylePicker;
    /** The drop-down with sub menus; `null` keeps its layout's colours. */
    hierarchicalDropdown: HierarchicalDropdownColors | null;
    /** The header's two lines; `null` keeps the text template's colour. */
    headerTypeColor: string | null;
    headerNameColor: string | null;

    radioButtonSpacing: number;
    checkboxSpacing: number;
    checkboxYOffset: number;
    radioButtonYOffset: number;
    namedTextYOffset: number;
    namedInputOffset: number;
    namedDropdownOffset: number;
    genericHorizontalSpacing: number;
    genericVerticalSpacing: number;
    sectionSpacing: number;
    sectionLeftRightMargin: number;
    headerMargin: number;
    headerBottomMarginWithLink: number;
    headerNameFontSize: number;
    minimumOptionHeight: number;
    minimumOptionSpacing: number;
    optionExtraUnderSpacing: number;
    optionExtraUnderLeftMargin: number;
    LRContainerMargin: number;
    LRContainerSpacing: number;
    LRContainerTopBottomPadding: number;
    inputSourceListMinHeight: number;
    buttonRowSpacing: number;
    menuRightOffset: number;
    containerButtonPaddingTop: number;
    containerButtonPaddingLeft: number;
    paddedSectionTop: number;
    paddedSectionLeft: number;

    frameColor: string;
    backgroundColor: string;
    advancedBackgroundColor: string;
    invalidInputBackgroundColor: string;
    /** Ubuntu leaves it at 0 in Flash and is given its ruler colour. */
    verticalSplitterColor: string;
    /** When above 0, the `Border` variant the surrounding border switches to. */
    surroundingBorderStyleId: number;
    yellowTextColor: string | null;
    softTextColor: string | null;
    redTextColor: string | null;
    /** A warning under an input. */
    warningTextColor: string;

    templates: WiredStyleTemplates;
}
