/**
 * Illumina's coloured themes (`wired_style_<theme>_illumina_xml`). Each is illumina with its own skins
 * and bitmaps, whose style ids start at `variant`, and its own colours; the sizes are illumina's.
 */
import { ILLUMINA_WIRED_STYLE } from './IlluminaWiredStyle';
import { WiredStyle, WiredStyleBannerTemplate, WiredStyleMessageEditorTemplate, WiredStyleSourceTypeSelectorTemplate, WiredStyleTextTemplate, WiredThemeName } from './WiredStyle';

interface WiredThemeColors {
    name: WiredThemeName;
    /** Illumina's style ids start at 100. */
    variant: number;
    dark: boolean;
    /** The frame and what is in it. */
    body: string;
    /** Under the advanced settings. */
    base: string;
    /** Dark lines, and the pixel or line that lights them from below. */
    split: string;
    splitLight: string;
    rulerLight: string;
    /** Texts; a `null` is the white of their text style. */
    text: string | null;
    inputText: string;
    soft: string;
    title: string;
    field: string;
    icon: string;
    menuBorder: string;
    menu: string;
    menuHovered: string;
    /** The template's border, when it is not the body's colour. */
    border?: string;
    /** The banner's fill, and its top three lines. */
    banner?: { fill: string; top: string };
    picker: {
        ink: string;
        field: string;
        arrow: string;
        muted: string;
        line: string;
        inactive: string;
        hovered: string;
        shadow: string;
        selected: string;
        glow: string;
        even: string;
        odd: string;
        node: string;
    };
}

const DARK_ASSET_PREFIX = 'wired_styles_dark_illumina_';
const LIGHT_ASSET_PREFIX = 'wired_styles_illumina_';
/** The invalid-number bubble, in every theme. */
const WARNING_BUBBLE_COLOR = '#482427';
const SWATCH_PALETTE_COLOR = '#bbbbbb';

const DARK_TEXT_COLORS = { invalidInputBackgroundColor: '#86343d', warningTextColor: '#ffbd70', yellowTextColor: '#f2da68', redTextColor: '#ff888b' };

const themeBanner = ({ banner }: WiredThemeColors, prefix: string): WiredStyleBannerTemplate => ({
    left: { asset: `${prefix}bg_left`, alpha: banner ? 1 : 0.96 },
    right: { asset: `${prefix}bg_right`, alpha: 1 },
    fill: banner ? { color: banner.fill, topColor: banner.top, alpha: 1 } : { color: '#000000', topColor: '#000000', alpha: 0x7A / 0xFF },
    fillOverLeft: !banner,
});

const createIlluminaTheme = (colors: WiredThemeColors): WiredStyle => {
    const { name, variant, dark, picker } = colors;
    const base = ILLUMINA_WIRED_STYLE.templates;
    const prefix = `wired_styles_${name.replace(' ', '_')}_`;
    const id = (offset: number) => String(variant + offset);
    const textStyle = dark ? 'il_regular_white' : 'il_regular';
    const buttonTextStyle = dark ? 'il_button_white' : 'il_button';
    const inputBorder = id(5);
    const text = (template: WiredStyleTextTemplate) => ({ ...template, textStyle, color: colors.text }) as const;
    const editor = base.messageEditor as WiredStyleMessageEditorTemplate;
    const sources = base.sourceTypeSelector as Extract<WiredStyleSourceTypeSelectorTemplate, { kind: 'segmented' }>;

    return {
        ...ILLUMINA_WIRED_STYLE,
        name,
        dark,
        assetPrefixes: [ prefix, dark ? DARK_ASSET_PREFIX : LIGHT_ASSET_PREFIX ],
        scrollbarVariant: id(0),
        headerNameColor: colors.title,
        frameColor: colors.body,
        backgroundColor: colors.body,
        advancedBackgroundColor: colors.base,
        verticalSplitterColor: colors.split,
        surroundingBorderStyleId: variant + 2,
        softTextColor: colors.soft,
        ...(dark ? DARK_TEXT_COLORS : {}),
        picker: {
            borderVariant: inputBorder,
            subListVariant: inputBorder,
            borderColor: picker.field,
            assetPrefix: prefix,
            textColor: picker.ink,
            placeholderColor: picker.muted,
            arrowColor: picker.arrow,
            splitterColor: picker.line,
            emptyColor: picker.ink,
            tabRowColor: picker.inactive,
            tabs: {
                selected: { fill: picker.selected, shadow: picker.glow, blend: 1 },
                hovered: { fill: picker.hovered, shadow: picker.shadow, blend: 1 },
                idle: { fill: picker.inactive, shadow: picker.shadow, blend: 0.72 },
            },
            rows: { text: picker.node, hoveredText: picker.ink, hovered: picker.selected, even: picker.even, odd: picker.odd },
        },
        hierarchicalDropdown: {
            borderVariant: inputBorder,
            borderColor: picker.field,
            scrollbarVariant: id(0),
            textColor: picker.ink,
            arrowColor: picker.arrow,
            rowHoveredColor: picker.hovered,
            rowSelectedColor: picker.selected,
            rowColors: [ picker.even, picker.odd ],
        },
        templates: {
            ...base,
            ruler: { height: 2, lines: [ { color: colors.split, alpha: 1 }, { color: colors.rulerLight, alpha: 1 } ] },
            rulerVertical: { color: colors.split },
            text: text(base.text),
            textBold: text(base.textBold),
            html: text(base.html),
            input: {
                ...base.input,
                borderVariant: inputBorder,
                borderColor: colors.field,
                textStyle,
                textColor: colors.inputText,
                backgroundColor: colors.field,
                charLimitWarn: { variant: '2', color: colors.menu, textStyle, textColor: colors.text },
                warningDisplay: { variant: inputBorder, color: WARNING_BUBBLE_COLOR, textStyle, textColor: colors.text },
            },
            dropdown: { ...base.dropdown, variant: id(0) },
            checkbox: { ...base.checkbox, variant: id(1) },
            radioButton: { ...base.radioButton, variant: id(0) },
            expandCollapse: { ...base.expandCollapse, arrowTint: null, upAsset: `${prefix}uparrow`, downAsset: `${prefix}downarrow` },
            iconButton: { ...base.iconButton, variant: id(2), iconTint: colors.icon },
            button: { ...base.button, variant: id(2), textStyle: buttonTextStyle },
            assetButton: { ...base.assetButton, variant: id(2) },
            miniButton: { kind: 'pressed', variant: id(2), size: 19, iconX: 3, iconY: 2, iconWidth: 13, iconHeight: 15 },
            sourceTypeSelector: {
                ...sources,
                leftVariant: id(4),
                middleVariant: id(6),
                rightVariant: id(5),
                splitterColor: colors.split,
                splitterShadowColor: colors.splitLight,
                assetPrefix: `habbo-window-manager-com/${dark ? DARK_ASSET_PREFIX : LIGHT_ASSET_PREFIX}icon_source_`,
            },
            slider: { ...base.slider, baseAsset: `${prefix}slider_bg`, baseTint: null, buttonAsset: `${prefix}slider_obj` },
            frame: { ...base.frame, variant: id(2), color: colors.body },
            quickMenu: {
                ...base.quickMenu,
                outerBorderColor: colors.menuBorder,
                innerBorderColor: colors.menu,
                itemHoverColor: colors.menuHovered,
                checkbox: { ...base.quickMenu.checkbox, variant: id(1) },
                text: { ...base.quickMenu.text, textStyle, color: colors.text },
                spacerLineColor: colors.split,
            },
            border: { variant: inputBorder, color: colors.border ?? colors.body },
            containerButton: { variant: id(2) },
            messageEditor: {
                ...editor,
                toolbar: {
                    ...editor.toolbar,
                    bold: { ...editor.toolbar.bold, variant: id(4) },
                    italic: { ...editor.toolbar.italic, variant: id(6) },
                    underline: { ...editor.toolbar.underline, variant: id(5) },
                    color: { ...editor.toolbar.color, variant: id(2) },
                    separatorColor: colors.split,
                    separatorShadowColor: colors.splitLight,
                    buttonVariant: id(2),
                    buttonTextStyle,
                    textStyle,
                    textColor: colors.text,
                },
                palette: { ...editor.palette, variant: inputBorder, color: SWATCH_PALETTE_COLOR },
            },
            banner: themeBanner(colors, prefix),
        },
    };
};

const MIDNIGHT = createIlluminaTheme({
    name: 'midnight illumina',
    variant: 210,
    dark: true,
    body: '#223449',
    base: '#122132',
    split: '#09121d',
    splitLight: '#485565',
    rulerLight: '#49596c',
    text: '#f0f6ff',
    inputText: '#f0f6ff',
    soft: '#c6ceda',
    title: '#a4acb7',
    field: '#162537',
    icon: '#dfe6f1',
    menuBorder: '#485565',
    menu: '#162537',
    menuHovered: '#354557',
    banner: { fill: '#111d2c', top: '#2a3543' },
    picker: { ink: '#f0f6ff', field: '#162537', arrow: '#cad2dc', muted: '#bac2cd', line: '#485565', inactive: '#304860', hovered: '#354557', shadow: '#0e1927', selected: '#176273', glow: '#62d9de', even: '#1e2f43', odd: '#162537', node: '#f0f6ff' },
});

export const ILLUMINA_THEME_WIRED_STYLES: Readonly<Record<WiredThemeName | 'holidays illumina', WiredStyle>> = {
    'dark illumina': createIlluminaTheme({
        name: 'dark illumina',
        variant: 200,
        dark: true,
        body: '#323232',
        base: '#1c1c1c',
        split: '#080808',
        splitLight: '#484848',
        rulerLight: '#525252',
        text: null,
        inputText: '#f2f2f2',
        soft: '#c8c8c8',
        title: '#b6b6b6',
        field: '#232323',
        icon: '#d8d8d8',
        menuBorder: '#545454',
        menu: '#222222',
        menuHovered: '#444444',
        border: '#343434',
        picker: { ink: '#f2f2f2', field: '#242424', arrow: '#cecece', muted: '#bebebe', line: '#505050', inactive: '#303030', hovered: '#414141', shadow: '#151515', selected: '#16555b', glow: '#58c6ca', even: '#2d2d2d', odd: '#242424', node: '#f2f2f2' },
    }),
    'midnight illumina': MIDNIGHT,
    'twilight illumina': createIlluminaTheme({
        name: 'twilight illumina',
        variant: 220,
        dark: true,
        body: '#48385f',
        base: '#31253f',
        split: '#1c142a',
        splitLight: '#60546d',
        rulerLight: '#6b5c7d',
        text: '#fff5ff',
        inputText: '#fff5ff',
        soft: '#dacfde',
        title: '#b7acbd',
        field: '#302441',
        icon: '#f1e6f3',
        menuBorder: '#60546d',
        menu: '#302441',
        menuHovered: '#544666',
        banner: { fill: '#2d213f', top: '#443854' },
        picker: { ink: '#fff5ff', field: '#302441', arrow: '#dbd1de', muted: '#cbc1d0', line: '#60546d', inactive: '#604b7b', hovered: '#544666', shadow: '#231a32', selected: '#765295', glow: '#d7afff', even: '#403255', odd: '#302441', node: '#fff5ff' },
    }),
    'forest illumina': createIlluminaTheme({
        name: 'forest illumina',
        variant: 230,
        dark: true,
        body: '#234439',
        base: '#132d25',
        split: '#091c15',
        splitLight: '#465e56',
        rulerLight: '#4a685c',
        text: '#f0fff2',
        inputText: '#f0fff2',
        soft: '#c6d9cc',
        title: '#a3b6ac',
        field: '#132e27',
        icon: '#dff0e3',
        menuBorder: '#465e56',
        menu: '#132e27',
        menuHovered: '#345147',
        banner: { fill: '#102b25', top: '#29423c' },
        picker: { ink: '#f0fff2', field: '#132e27', arrow: '#cadbcf', muted: '#b9cbbf', line: '#465e56', inactive: '#335b49', hovered: '#345147', shadow: '#0c221c', selected: '#226b53', glow: '#8ae5b1', even: '#1e3d33', odd: '#132e27', node: '#f0fff2' },
    }),
    'rose illumina': createIlluminaTheme({
        name: 'rose illumina',
        variant: 240,
        dark: false,
        body: '#ffedf4',
        base: '#fcdeeb',
        split: '#c898ab',
        splitLight: '#feeaf2',
        rulerLight: '#fff7fa',
        text: '#231d20',
        inputText: '#231d20',
        soft: '#50464b',
        title: '#594c52',
        field: '#fffdfe',
        icon: '#a37487',
        menuBorder: '#feeaf2',
        menu: '#fffdfe',
        menuHovered: '#fef2f7',
        banner: { fill: '#ffd2e2', top: '#ffdeea' },
        picker: { ink: '#231d20', field: '#fffdfe', arrow: '#a57689', muted: '#75656d', line: '#feeaf2', inactive: '#fffafc', hovered: '#fef2f7', shadow: '#feeaf2', selected: '#f8b8d2', glow: '#c67196', even: '#fef2f7', odd: '#fffafc', node: '#30282c' },
    }),
    'frost illumina': createIlluminaTheme({
        name: 'frost illumina',
        variant: 180,
        dark: false,
        body: '#eff9ff',
        base: '#dfedf7',
        split: '#97b3c3',
        splitLight: '#ecf7fd',
        rulerLight: '#f8fcff',
        text: '#192127',
        inputText: '#192127',
        soft: '#414b52',
        title: '#45525c',
        field: '#ffffff',
        icon: '#728ea1',
        menuBorder: '#ecf7fd',
        menu: '#ffffff',
        menuHovered: '#f4f9fc',
        banner: { fill: '#d1eaf5', top: '#def0f8' },
        picker: { ink: '#192127', field: '#ffffff', arrow: '#748fa1', muted: '#606d77', line: '#ecf7fd', inactive: '#fbfdfe', hovered: '#f4f9fc', shadow: '#ecf7fd', selected: '#b5e3f7', glow: '#569fc3', even: '#f4f9fc', odd: '#fbfdfe', node: '#253039' },
    }),
    'crimson illumina': createIlluminaTheme({
        name: 'crimson illumina',
        variant: 190,
        dark: true,
        body: '#70232c',
        base: '#47141b',
        split: '#290a0f',
        splitLight: '#67474b',
        rulerLight: '#8b4a50',
        text: '#fff2ec',
        inputText: '#fff2ec',
        soft: '#e2c8c5',
        title: '#bea4a3',
        field: '#39141b',
        icon: '#f6e1dd',
        menuBorder: '#67474b',
        menu: '#39141b',
        menuHovered: '#6b353c',
        banner: { fill: '#420f18', top: '#57282f' },
        picker: { ink: '#fff2ec', field: '#39141b', arrow: '#ddccc8', muted: '#cebab8', line: '#67474b', inactive: '#983541', hovered: '#6b353c', shadow: '#2c0e13', selected: '#b52236', glow: '#ff978a', even: '#5e1e27', odd: '#39141b', node: '#fff2ec' },
    }),
    'holidays illumina': { ...MIDNIGHT, name: 'holidays illumina', headerTypeColor: '#ffdb91', headerNameColor: '#c3e7fb' },
};
