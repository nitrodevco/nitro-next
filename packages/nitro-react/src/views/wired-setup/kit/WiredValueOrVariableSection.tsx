/**
 * One field that takes a number or a variable (`ValueOrVariableSection`): a text input with icons at
 * its right end (the reference's target type, when the section offers more than one, and the one
 * that opens the popup), and a variable picker dropped from the input with a header over its tabs:
 *
 * - "Variable source:": the merged input source the section claims (its control moves here from the
 *   advanced settings), with the "furni picks" button and the target selector.
 * - With `sameHolderTarget`, "Use the same furni or user as the target variable", enabled while the
 *   reference is on the box's own furni or user target; ticked, it locks the source and its
 *   selector.
 *
 * Typing a number makes the value option, a name the variable option. An invalid text tints the
 * input, shows its message above it and keeps a save from going out. Picking a variable in the popup
 * closes it, as does a press outside.
 *
 * Controlled: the typed text is the section's own, rewritten whenever the state changes other than
 * by typing. With `variableOnlyOrEmpty` (the link dataframe rows' "Variable text") an empty field
 * selects no variable and is valid, a number is not. With `title` null there is no section, only the
 * input, for the owner to place (Variable Age's time row).
 */
import { IWiredVariable } from '@nitrodevco/nitro-packets';
import { Container } from 'pixi.js';
import { useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { useTranslation } from '#base/context/system';
import { Box, ColorLayer, FloatingPopup, getGlobalRect, LayoutImage, Region, ThemeImage, useLatest } from '#base/theme';
import { determineInitialVariablePickerTab, filterPickerVariables, getPickerSelectedVariable, getTypeNameForSource, getVariablePickerHistory, isValueOrVariableOnSameHolder, isValueOrVariableSameHolderEligible, readValueOrVariableText, registerWiredFormValidationSource, selectPickerVariable, subscribeVariablePickerHistory, VALUE_OR_VARIABLE_ERROR_VARIABLE_OR_EMPTY, VALUE_OR_VARIABLE_OPTION_VARIABLE, valueOrVariableEligibleVariables, valueOrVariableSelectable, valueOrVariableValidationError, VARIABLE_PICKER_TAB_SEARCH, WiredValueOrVariableState } from '#base/wired';

import { useWiredDisabled } from './useWiredDisabled';
import { useWiredFlow } from './useWiredFillLayout';
import { WiredCheckboxGroup } from './WiredCheckboxGroup';
import { WiredFlow } from './WiredFlow';
import { WiredInputField } from './WiredInputField';
import { WiredInputSourceClaimReactContext } from './wiredKitContexts';
import { WiredPaddedContainer } from './WiredPaddedContainer';
import { WiredSection } from './WiredSection';
import { WiredSourceTypeSelector } from './WiredSourceTypeSelector';
import { WiredSplitter } from './WiredSplitter';
import { useWiredStyle } from './WiredStyleContext';
import { WiredVariablePickerExpandedView } from './WiredVariablePickerExpandedView';

/** One icon region, or both (the target type's shows only for a variable). */
const ICON_WIDTH = 19;
const ICONS_WIDTH = 40;

const VARIABLE_SOURCE_TITLE = '${wiredfurni.params.sources.merged.title.variables}';

export interface WiredValueOrVariableSectionProps {
    /** The section title, a literal or `${key}`; null for the bare input. */
    title: string | null;
    /** The merged input source the section draws in its popup. */
    mergedId: number;
    /** The targets the popup's selector offers. */
    sourceTypeOptions: readonly number[];
    /** The number's range. */
    min: number;
    max: number;
    state: WiredValueOrVariableState;
    onChange: (state: WiredValueOrVariableState, variable?: IWiredVariable | null) => void;
    onSourceTypeSelect: (sourceType: number) => void;
    /** The room's variables. */
    variables: readonly IWiredVariable[] | null | undefined;
    roomId: number;
    /** The box's own target: offers "same holder". */
    sameHolderTarget?: number;
    /** What else a referenced variable must be. */
    variableFilter?: (variable: IWiredVariable) => boolean;
    /** The input's own width; absent or negative, it fills. */
    inputWidth?: number;
    /** A variable or an empty field, never a number. */
    variableOnlyOrEmpty?: boolean;
    /** With a title: `splitterVisible`. Default `true`. */
    splitterVisible?: boolean;
    disabled?: boolean;
}

interface OpenPopup {
    x: number;
    y: number;
    width: number;
}

/** What the input shows for the state. */
const textOf = (state: WiredValueOrVariableState, selected: IWiredVariable | null): string =>
    (state.option === VALUE_OR_VARIABLE_OPTION_VARIABLE) ? (selected?.variableName ?? '') : String(state.value);

export const WiredValueOrVariableSection = ({ title, mergedId, sourceTypeOptions, min, max, state, onChange, onSourceTypeSelect, variables, roomId, sameHolderTarget, variableFilter, inputWidth, variableOnlyOrEmpty = false, splitterVisible, disabled: ownDisabled }: WiredValueOrVariableSectionProps) => {
    const t = useTranslation();
    const style = useWiredStyle();
    const disabled = useWiredDisabled(ownDisabled);
    const flow = useWiredFlow();
    const claims = useContext(WiredInputSourceClaimReactContext);
    const anchorRef = useRef<Container>(null);
    const selected = getPickerSelectedVariable(variables, state.picker);
    const [ text, setText ] = useState(() => textOf(state, selected));
    const [ check, setCheck ] = useState(() => ({ valid: (state.option !== VALUE_OR_VARIABLE_OPTION_VARIABLE) || (!!selected && valueOrVariableSelectable(selected, variableFilter)), ambiguous: false }));
    const [ popup, setPopup ] = useState<OpenPopup | null>(null);
    const [ query, setQuery ] = useState('');
    const [ tabId, setTabId ] = useState<number | null>(null);
    const typedRef = useRef(false);
    const history = useSyncExternalStore(subscribeVariablePickerHistory, () => getVariablePickerHistory(roomId, state.picker.target));
    const claim = claims?.claim;

    // The offered targets, plus the current one when the box holds one they lack.
    const targets = sourceTypeOptions.includes(state.picker.target) ? sourceTypeOptions : [ ...sourceTypeOptions, state.picker.target ];
    const onSameHolder = (sameHolderTarget !== undefined) && isValueOrVariableOnSameHolder(state, sameHolderTarget);
    const sameHolderEligible = (sameHolderTarget !== undefined) && isValueOrVariableSameHolderEligible(state, sameHolderTarget);
    // A variable-or-empty field is fine empty or with a variable it accepts.
    const variableOrEmptyError = () => (((text.length === 0) || (check.valid && (state.option === VALUE_OR_VARIABLE_OPTION_VARIABLE) && !!selected && valueOrVariableSelectable(selected, variableFilter))) ? null : VALUE_OR_VARIABLE_ERROR_VARIABLE_OR_EMPTY);
    const error = disabled ? null : (variableOnlyOrEmpty ? variableOrEmptyError() : valueOrVariableValidationError(state, check.valid, check.ambiguous, variables, variableFilter));
    const errorText = error ? t(error.key, error.fallback) : null;

    const errorRef = useLatest(errorText);

    // The merged source is the section's while it is built.
    useEffect(() => claim?.(mergedId), [ claim, mergedId ]);

    // A save asks the section for its error.
    useEffect(() => registerWiredFormValidationSource(() => errorRef.current), []);

    // The state changed from outside the input (the popup, a target change, a reset): show it.
    useEffect(() => {
        if (typedRef.current) {
            typedRef.current = false;

            return;
        }

        const current = getPickerSelectedVariable(variables, state.picker);

        setText(textOf(state, current));
        setCheck({ valid: (state.option !== VALUE_OR_VARIABLE_OPTION_VARIABLE) || (!!current && valueOrVariableSelectable(current, variableFilter)), ambiguous: false });
        // `state` itself changes identity on every form update; these are what the input shows (the
        // variable's name too: the room's list may arrive after the editor opened).
    }, [ state.option, state.value, state.picker.variableId, state.picker.target, selected?.variableName ]);

    const type = (next: string) => {
        const read = readValueOrVariableText(next, min, max, valueOrVariableEligibleVariables(variables, state, variableFilter));

        setText(next);
        setCheck({ valid: read.valid, ambiguous: read.ambiguous });

        const nextState: WiredValueOrVariableState = {
            ...state,
            option: read.option,
            value: read.value ?? state.value,
            // An emptied variable-or-empty field selects no variable.
            picker: read.variable ? selectPickerVariable(state.picker, read.variable) : ((variableOnlyOrEmpty && (next.length === 0)) ? selectPickerVariable(state.picker, null) : state.picker),
        };

        if ((nextState.option === state.option) && (nextState.value === state.value) && (nextState.picker === state.picker)) return;

        typedRef.current = true;
        onChange(nextState, read.variable ?? null);
    };

    const togglePopup = () => {
        if (popup) return setPopup(null);

        const anchor = anchorRef.current;

        if (!anchor || disabled) return;

        const rect = getGlobalRect(anchor);

        setQuery(selected?.variableName ?? '');
        setTabId(current => current ?? determineInitialVariablePickerTab(selected));
        setPopup({ x: rect.x, y: rect.y + rect.height, width: rect.width });
    };

    /** A pick is the variable option; a variable closes the popup. */
    const pick = (variable: IWiredVariable | null, keepOpen: boolean) => {
        setQuery(variable?.variableName ?? '');

        if (variable && !keepOpen) setPopup(null);

        onChange({ ...state, option: VALUE_OR_VARIABLE_OPTION_VARIABLE, picker: selectPickerVariable(state.picker, variable) }, variable);
    };

    const pickerVariables = filterPickerVariables(variables, state.picker.target, state.picker.initialVariableId);
    const showsTarget = (state.option === VALUE_OR_VARIABLE_OPTION_VARIABLE) && (targets.length > 1);
    const targetName = getTypeNameForSource(state.picker.target);
    const claimed = claims?.render(mergedId) ?? null;
    const targetSelector = (targets.length > 1) && (
        <WiredSourceTypeSelector
            options={targets}
            selected={state.picker.target}
            onSelect={sourceType => !onSameHolder && onSourceTypeSelect(sourceType)}
            disabled={onSameHolder}
        />
    );

    const header = (
        // The header list is as wide as the input.
        <Box layout={{ width: popup?.width ?? 0, flexDirection: 'column', alignItems: 'stretch', gap: style.genericVerticalSpacing }}>
            {/* The picker around it is filled with the themes' field colour. */}
            {style.picker.borderColor && <ColorLayer color={style.backgroundColor} />}
            {claimed
                ? (
                        <>
                            <WiredPaddedContainer
                                left={style.genericHorizontalSpacing}
                                top={style.genericVerticalSpacing}
                                right={style.genericHorizontalSpacing}
                                bottom={0}
                            >
                                <WiredSection
                                    title={VARIABLE_SOURCE_TITLE}
                                    titleColor={style.softTextColor}
                                    splitterVisible={false}
                                    disabled={onSameHolder || claimed.disabled}
                                    headerOptions={(
                                        <>
                                            {claimed.headerOptions}
                                            {targetSelector}
                                        </>
                                    )}
                                >
                                    <Box layout={{ minHeight: style.inputSourceListMinHeight + (2 * style.LRContainerTopBottomPadding), flexDirection: 'column', justifyContent: 'center' }}>
                                        {claimed.control}
                                    </Box>
                                </WiredSection>
                            </WiredPaddedContainer>
                            <WiredSplitter />
                        </>
                    )
                : targetSelector && (
                    <WiredSection
                        title="${wiredfurni.params.variables.reference_value.target}"
                        splitterVisible={false}
                    >
                        {targetSelector}
                    </WiredSection>
                )}
            {(sameHolderTarget !== undefined) && (
                <>
                    <WiredPaddedContainer
                        left={style.genericHorizontalSpacing}
                        top={0}
                        right={style.genericHorizontalSpacing}
                        bottom={0}
                    >
                        <WiredCheckboxGroup
                            options={[ { label: '${wiredfurni.params.variables.reference_value.same_holder}', selected: !!state.sameHolder } ]}
                            onToggle={(_id, sameHolder) => onChange({ ...state, sameHolder, option: sameHolder ? VALUE_OR_VARIABLE_OPTION_VARIABLE : state.option })}
                            disabled={!sameHolderEligible}
                        />
                    </WiredPaddedContainer>
                    <WiredSplitter />
                </>
            )}
        </Box>
    );

    const icons = (
        <>
            {showsTarget && (
                <Region
                    tooltip={t(`wiredfurni.params.sourcetype.${targetName}`, `wiredfurni.params.sourcetype.${targetName}`)}
                    layout={{ width: ICON_WIDTH, height: '100%', justifyContent: 'center', alignItems: 'center' }}
                >
                    <ThemeImage
                        src={LayoutImage(`habbo-user-defined-room-events-com/icon_source_${targetName}.png`)}
                        bitmap={{ stretchedX: false, stretchedY: false, fitSizeToContents: true }}
                    />
                </Region>
            )}
            <Region
                tooltip={t('wiredfurni.params.variables.reference_value.popup', 'wiredfurni.params.variables.reference_value.popup')}
                cursor={disabled ? 'default' : 'pointer'}
                onPointerTap={togglePopup}
                layout={{ width: ICON_WIDTH, height: '100%', justifyContent: 'center', alignItems: 'center' }}
            >
                <ThemeImage
                    src={LayoutImage('habbo-user-defined-room-events-com/icon_variable_reference.png')}
                    bitmap={{ stretchedX: false, stretchedY: false, fitSizeToContents: true }}
                />
            </Region>
        </>
    );

    const input = (
        <Box
            ref={anchorRef}
            layout={{ flexDirection: 'column', alignItems: 'stretch', flexGrow: ((flow === 'row') && ((inputWidth ?? -1) < 0)) ? 1 : 0, flexShrink: (flow === 'row') ? 1 : 0, minWidth: 0 }}
        >
            {/* The input sits in this column, whatever the section's own container is: a row would give it a zero flex basis along the column. */}
            <WiredFlow direction="column">
                <WiredInputField
                    value={text}
                    onChange={type}
                    fieldWidth={inputWidth}
                    warning={errorText}
                    disabled={disabled}
                    trailing={icons}
                    trailingWidth={showsTarget ? ICONS_WIDTH : ICON_WIDTH}
                />
            </WiredFlow>
            {popup && (
                <FloatingPopup
                    x={popup.x}
                    y={popup.y}
                    onOutsideClick={() => setPopup(null)}
                >
                    <WiredVariablePickerExpandedView
                        x={popup.x}
                        y={popup.y}
                        width={popup.width}
                        pickerVariables={pickerVariables}
                        history={history}
                        filter={variable => valueOrVariableSelectable(variable, variableFilter)}
                        query={query}
                        tabId={tabId ?? determineInitialVariablePickerTab(selected)}
                        onQueryChange={(value) => {
                            setQuery(value);
                            setTabId(VARIABLE_PICKER_TAB_SEARCH);
                        }}
                        onTabChange={setTabId}
                        onSelect={pick}
                        onEscape={() => setPopup(null)}
                        header={header}
                    />
                </FloatingPopup>
            )}
        </Box>
    );

    if (title === null) return input;

    return (
        <WiredSection
            title={title}
            splitterVisible={splitterVisible}
        >
            {input}
        </WiredSection>
    );
};
