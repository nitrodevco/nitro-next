/**
 * The types of a theme component's variant, the props every themed component takes and what
 * `useThemeVariant` takes and resolves.
 */
import { BoxLayout } from '../Box';
import { VariantCascadeMap } from '../cascade';
import { InteractionHandlers, InteractionState, InteractionStates } from '../hooks';
import { BackgroundLayerConfig } from '../layer';
import { DynamicStyleName } from './dynamicStyles';
import { PointerHandlerProps } from './interaction';
import { ThemeTintMode } from './subtractTint';
import { TextStyleKey } from './textStyles';

/**
 * A Flash layout element's metadata besides `style` (our `variant`), accepted by every themed
 * component. `tags` and `params` are not carried, as what they do becomes props (see
 * `TemplateView`). `tooltip` is `tool_tip_caption`, shown on hover; `dynamicStyle` the hover/press
 * effect (`utils/dynamicStyles.ts`), hosted by `Region`, `Button`, `ButtonThick` and
 * `ContainerButton`. `visible` and `dynamicStyle` apply where a component forwards them to its
 * `Box`.
 */
export type ThemeLayoutMeta = {
    name?: string;
    tooltip?: string;
    /** In ms; `TOOLTIP_DELAY_MS` (500) when absent. */
    tooltipDelay?: number;
    dynamicStyle?: DynamicStyleName;
    visible?: boolean;
    dropShadow?: DropShadowConfig;
};

/** A layout's `<filters><DropShadowFilter .../></filters>` - Flash's own field names/units. */
export type DropShadowConfig = {
    distance?: number;
    /** Degrees, Flash convention (45 = down-right). */
    angle?: number;
    color?: string;
    alpha?: number;
    blur?: number;
};

export type ThemeBase = {
    layout?: BoxLayout;
    tintColor?: string;
    /**
     * `false` for a skin whose every entity is `colorize="false"`: Flash copies those untinted, so
     * `useThemeVariant` drops both the variant's `tintColor` and a call site's (keeping the wired
     * dialog's `frameColor` off the illumina light frame). A skin with only some such entities cuts
     * them into an `overlay` or `plain` instead.
     */
    colorize?: boolean;
    /**
     * How the tint colours the art: `multiply` (the client's `ColorTransform`, the default) or
     * `subtract`, for theme skins drawn for that. Not in Flash. A call site's value wins over the
     * variant's.
     */
    tintMode?: ThemeTintMode;
    textStyle?: TextStyleKey;
    textColor?: string;
    zIndex?: number;
} & ThemeLayoutMeta;

export type ThemeVariant = {
    layer?: BackgroundLayerConfig;
    /**
     * The `colorize="false"` pieces, drawn untinted over `layer`. A variant whose only art is
     * untinted uses `overlay` instead; this is for one that needs both (the ubuntu frames).
     */
    plain?: BackgroundLayerConfig;
    overlay?: BackgroundLayerConfig;
} & ThemeBase;

export type ThemeWithStatesVariant = {
    states?: InteractionStates<BackgroundLayerConfig>;
    overlays?: InteractionStates<BackgroundLayerConfig>;
} & ThemeBase;

export type AnyThemeVariant = ThemeVariant | ThemeWithStatesVariant;

export type ThemeVariants<T extends AnyThemeVariant> = Record<string, T>;

export type ThemeProps<T extends AnyThemeVariant> = {
    variant?: keyof ThemeVariants<T>;
    defaultVariant?: keyof ThemeVariants<T>;
} & ThemeBase & PointerHandlerProps;

export type ThemeOptions<T extends AnyThemeVariant = AnyThemeVariant> = {
    /** The component's key in the theme (`themeRegistry.ts`). */
    cascadeKey: string;
    variant?: keyof ThemeVariants<T>;
    defaultVariant?: keyof ThemeVariants<T>;
    tintColor?: string;
    textStyle?: TextStyleKey;
    textColor?: string;
    /** `false` says the layout has none, overriding the variant's default. */
    dropShadow?: DropShadowConfig | false;
    /** Shown after the client's delay while hovered. */
    tooltip?: string;
    /** In ms; 500 when absent. */
    tooltipDelay?: number;
    disabled?: boolean;
    selected?: boolean;
    /** Held pressed whatever the pointer does, as a picker keeps its choice. */
    pressed?: boolean;
    /** Track hover/press even without a pointer handler (a `dynamicStyle` host needs the state). */
    interactive?: boolean;
} & PointerHandlerProps;

export type ThemeResult<T extends AnyThemeVariant = AnyThemeVariant> = {
    resolvedVariant: string;
    ownCascade: VariantCascadeMap | undefined;
    config: T;
    state: InteractionState;
    handlers: InteractionHandlers;
    resolvedLayer: BackgroundLayerConfig | undefined;
    resolvedPlain: BackgroundLayerConfig | undefined;
    resolvedOverlay: BackgroundLayerConfig | undefined;
    resolvedShadow: DropShadowConfig | undefined;
    resolvedTint: string | undefined;
    resolvedTextStyle: TextStyleKey | undefined;
    resolvedTextColor: string | undefined;
};
