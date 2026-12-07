/**
 * `addons/variablefx/presets/VariableFxVisualizationSettingsPreset` - the "style" section of a
 * Variable FX addon: the style dropdown beside the title (`SectionParam.headerOptionLeft`, title
 * lowered by `namedDropdownOffset`), then in a surrounding border (5px) the preview block and, in a
 * plain bordered box (6/5/6/5), the soft bold "visualization" caption over seven named dropdowns:
 * colour, width, renderer, sub renderer, segments, icon and icon alignment.
 *
 * `refreshForStyle` is derived here from the state on every render: which dropdowns the category
 * shows at all (`categoryUses*Selector`), what each offers for the current style (or a single
 * "not applicable" entry), which are disabled (a list of one, or width while segments are set),
 * and the shown names all as wide as the widest (`alignSelectorNames`). A change goes through
 * `changeVariableFxVisualization` (`stateChanged`: apply, sanitise, refresh, redraw the preview).
 *
 * The kit's dropdown reads id -1 as "nothing selected", so the "not applicable" entry Flash selects
 * by that id shows as the dropdown's caption instead - the same text in the same place.
 *
 * Colour captions get the dynamic or (outside the number display) metallic prefix. The style and the
 * icon are picked in build 116's drop-down with sub menus, a campaign's in one of its own
 * (`VariableFxIconOptions`).
 */
import { VariableFxPaintColors } from '@nitrodevco/nitro-renderer';
import { Fragment } from 'react';

import { getVariableFxCategory, getVariableFxSubRendererOptions, VARIABLE_FX_CATEGORY_NUMBER_DISPLAY, VARIABLE_FX_ICON_IDS, variableFxCategoryUsesColorSelector, variableFxCategoryUsesIconSelector, variableFxCategoryUsesRendererSelector, variableFxCategoryUsesSegmentsSelector, variableFxCategoryUsesSubRendererSelector, variableFxCategoryUsesWidthSelector, variableFxCurrentStyle, variableFxIconOptions, VariableFxOption, variableFxRendererSupportsSegments, variableFxSegmentRendererId, VariableFxState, variableFxStyleOptions, WiredDropdownOption, WiredElementContext } from '#base/wired';

import { useWiredCaption } from '../../../../kit/useWiredCaption';
import { WiredHierarchicalDropdown } from '../../../../kit/WiredHierarchicalDropdown';
import { WiredNamedDropdown } from '../../../../kit/WiredNamedDropdown';
import { WiredPaddedContainer } from '../../../../kit/WiredPaddedContainer';
import { WiredSection } from '../../../../kit/WiredSection';
import { WiredSimpleList } from '../../../../kit/WiredSimpleList';
import { useWiredStyle } from '../../../../kit/WiredStyleContext';
import { WiredText } from '../../../../kit/WiredText';
import { measureWiredText, wiredTextFormat } from '../../../../kit/wiredTextFormat';
import { VariableFxPreviewBlock } from './VariableFxPreviewBlock';

const NOT_APPLICABLE_OPTION_ID = -1;
const METALLIC_COLOR_PREFIX_KEY = 'wiredfurni.params.variablefx.color.prefix.metallic';
const DYNAMIC_COLOR_PREFIX_KEY = 'wiredfurni.params.variablefx.color.prefix.dynamic';

const SEGMENTS_OPTIONS: WiredDropdownOption[] = [
    { id: 0, label: '${wiredfurni.params.variablefx.visualization.segments.not_specified}' },
    ...Array.from({ length: 100 }, (_, index) => ({ id: index + 1, label: String(index + 1) })),
];

const ICON_ALIGNMENT_OPTIONS: WiredDropdownOption[] = [
    { id: 0, label: '${wiredfurni.params.variablefx.icon_alignment.left}' },
    { id: 1, label: '${wiredfurni.params.variablefx.icon_alignment.right}' },
    { id: 2, label: '${wiredfurni.params.variablefx.icon_alignment.double}' },
];

const ICON_NAME = '${wiredfurni.params.variablefx.visualization.icon}';
const ICON_OPTIONS = variableFxIconOptions();
const NOT_APPLICABLE_OPTIONS: WiredDropdownOption[] = [ { id: NOT_APPLICABLE_OPTION_ID, label: '${wiredfurni.params.variablefx.not_applicable}' } ];

const optionVector = (options: readonly VariableFxOption[]): WiredDropdownOption[] => options.map(option => ({ id: option.id, label: '${' + option.key + '}' }));

const optionVectorWithDefault = (options: readonly VariableFxOption[], fallback: VariableFxOption): WiredDropdownOption[] => optionVector((options.length > 0) ? options : [ fallback ]);

const selectorHasEditableOptions = (options: readonly unknown[], id: number): boolean => (options.length > 1) && (id !== NOT_APPLICABLE_OPTION_ID);

const isDynamicColor = (option: VariableFxOption): boolean =>
    (option.runtimeValue === 'DYNAMIC_RED_TO_GREEN') || (option.runtimeValue === 'DYNAMIC_LEVELLING') || (option.runtimeValue === 'DYNAMIC_TEAM_COLOR');

/** `colorDisplayString`. */
const colorDisplayString = (option: VariableFxOption, categoryId: number): string => {
    let prefix: string | null = null;

    if (isDynamicColor(option)) prefix = DYNAMIC_COLOR_PREFIX_KEY;
    else if (VariableFxPaintColors.resolve(option.runtimeValue).isMetallic && (categoryId !== VARIABLE_FX_CATEGORY_NUMBER_DISPLAY)) prefix = METALLIC_COLOR_PREFIX_KEY;

    return (prefix === null) ? '${' + option.key + '}' : '${' + prefix + '} ${' + option.key + '}';
};

/** One named dropdown as `refreshForStyle` leaves it. */
interface VisualizationSelector {
    key: 'colorId' | 'widthId' | 'rendererId' | 'subRendererId' | 'segments' | 'iconAlignment';
    name: string;
    options: WiredDropdownOption[];
    selected: number;
    visible: boolean;
    disabled: boolean;
}

export interface VariableFxVisualizationSettingsProps {
    state: VariableFxState;
    /** The preview's rebuild key - see `VariableFxPreview`. */
    previewKey: string;
    ctx: WiredElementContext;
    onChange: (patch: Partial<VariableFxState>) => void;
}

export const VariableFxVisualizationSettings = ({ state, previewKey, ctx, onChange }: VariableFxVisualizationSettingsProps) => {
    const style = useWiredStyle();
    const caption = useWiredCaption();

    const category = getVariableFxCategory(state.categoryId);
    const current = variableFxCurrentStyle(state);
    const subRenderers = getVariableFxSubRendererOptions(current);
    const segmentsSupported = variableFxRendererSupportsSegments(variableFxSegmentRendererId(state));
    const segmentsSet = segmentsSupported && (state.segments > 0);
    const usesIcon = variableFxCategoryUsesIconSelector(state.categoryId);

    const selectors: VisualizationSelector[] = [
        {
            key: 'colorId',
            name: '${wiredfurni.params.variablefx.visualization.color}',
            options: ((current.colorOptions.length > 0) ? current.colorOptions : [ current.defaultColor ]).map(option => ({ id: option.id, label: colorDisplayString(option, state.categoryId) })),
            selected: state.colorId,
            visible: variableFxCategoryUsesColorSelector(state.categoryId),
            disabled: !selectorHasEditableOptions(current.colorOptions, current.defaultColor.id),
        },
        {
            key: 'widthId',
            name: '${wiredfurni.params.variablefx.visualization.width}',
            options: optionVectorWithDefault(current.widthOptions, current.defaultWidth),
            selected: state.widthId,
            visible: variableFxCategoryUsesWidthSelector(state.categoryId),
            disabled: !selectorHasEditableOptions(current.widthOptions, current.defaultWidth.id) || segmentsSet,
        },
        {
            key: 'rendererId',
            name: '${wiredfurni.params.variablefx.visualization.renderer}',
            options: optionVectorWithDefault(current.rendererOptions, current.defaultRenderer),
            selected: state.rendererId,
            visible: variableFxCategoryUsesRendererSelector(state.categoryId),
            disabled: !selectorHasEditableOptions(current.rendererOptions, current.defaultRenderer.id),
        },
        {
            key: 'subRendererId',
            name: '${wiredfurni.params.variablefx.visualization.sub_renderer}',
            options: (subRenderers.length > 0) ? optionVector(subRenderers) : NOT_APPLICABLE_OPTIONS,
            selected: (subRenderers.length > 0) ? state.subRendererId : NOT_APPLICABLE_OPTION_ID,
            visible: variableFxCategoryUsesSubRendererSelector(state.categoryId),
            disabled: !selectorHasEditableOptions(subRenderers, state.subRendererId),
        },
        {
            key: 'segments',
            name: '${wiredfurni.params.variablefx.visualization.segments}',
            options: segmentsSupported ? SEGMENTS_OPTIONS : NOT_APPLICABLE_OPTIONS,
            selected: segmentsSupported ? state.segments : NOT_APPLICABLE_OPTION_ID,
            visible: variableFxCategoryUsesSegmentsSelector(state.categoryId),
            disabled: !segmentsSupported,
        },
        {
            key: 'iconAlignment',
            name: '${wiredfurni.params.variablefx.visualization.icon_alignment}',
            options: current.supportsIcon ? ICON_ALIGNMENT_OPTIONS : NOT_APPLICABLE_OPTIONS,
            selected: current.supportsIcon ? state.iconAlignment : NOT_APPLICABLE_OPTION_ID,
            visible: usesIcon,
            disabled: !current.supportsIcon,
        },
    ];
    const shown = selectors.filter(selector => selector.visible);

    // `alignSelectorNames` - every shown name as wide as the widest.
    const nameFormat = wiredTextFormat(style.templates.text);
    const names = [ ...shown.map(selector => selector.name), ...(usesIcon ? [ ICON_NAME ] : []) ];
    const nameWidth = names.reduce((width, name) => Math.max(width, measureWiredText(caption(name), nameFormat) ?? 0), 0);

    return (
        <WiredSection
            keepsFirstSplitter
            title="${wiredfurni.params.variablefx.visualization.style}"
            titleYOffset={style.namedDropdownOffset}
            headerOptionLeft={(
                <WiredHierarchicalDropdown
                    options={variableFxStyleOptions(category.styles)}
                    value={String(state.styleId)}
                    onSelect={styleId => onChange({ styleId: Number(styleId) })}
                />
            )}
        >
            <WiredPaddedContainer
                left={5}
                top={5}
                right={5}
                bottom={5}
                bordered
            >
                <WiredSimpleList spacing={style.genericVerticalSpacing}>
                    <VariableFxPreviewBlock
                        state={state}
                        refreshKey={previewKey}
                        ctx={ctx}
                    />
                    <WiredPaddedContainer
                        left={6}
                        top={5}
                        right={6}
                        bottom={5}
                        bordered
                        plainBorder
                    >
                        <WiredSimpleList spacing={style.genericVerticalSpacing}>
                            <WiredText
                                text="${wiredfurni.params.variablefx.visualization}"
                                bold
                                color={style.softTextColor}
                            />
                            <WiredSimpleList spacing={style.genericVerticalSpacing}>
                                {shown.map(selector => (
                                    <Fragment key={selector.key}>
                                        {/* The icon's own row comes before its alignment. */}
                                        {(selector.key === 'iconAlignment') && (
                                            <WiredSimpleList
                                                vertical={false}
                                                centerVertically
                                            >
                                                <WiredText
                                                    text={ICON_NAME}
                                                    mode="stretch"
                                                    width={nameWidth}
                                                />
                                                <WiredHierarchicalDropdown
                                                    options={ICON_OPTIONS}
                                                    // `init`: an icon the picker does not list shows as none.
                                                    value={VARIABLE_FX_ICON_IDS.includes(state.icon) ? state.icon : ''}
                                                    onSelect={icon => onChange({ icon })}
                                                    disabled={!current.supportsIcon}
                                                />
                                            </WiredSimpleList>
                                        )}
                                        <WiredNamedDropdown
                                            name={selector.name}
                                            nameWidth={nameWidth}
                                            options={selector.options}
                                            selected={selector.selected}
                                            onSelect={id => onChange({ [selector.key]: id })}
                                            caption={selector.options.find(option => option.id === NOT_APPLICABLE_OPTION_ID)?.label}
                                            disabled={selector.disabled}
                                        />
                                    </Fragment>
                                ))}
                            </WiredSimpleList>
                        </WiredSimpleList>
                    </WiredPaddedContainer>
                </WiredSimpleList>
            </WiredPaddedContainer>
        </WiredSection>
    );
};
