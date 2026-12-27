/**
 * The base of the six Variable FX add-ons (health points, progress bar, levelling progress, status
 * bar, boss bar, number display): an effect drawn over the users or furni of the box's source type
 * showing one of their variables. Each subclass only fixes its category (`categoryId`) and, for two
 * of them, one more int param or the string param.
 *
 * Int params: `[ sourceType, visibility, showMode, updateMask, showOnMouseHover, showDuration,
 * styleId, colorId, widthId, rendererId, defaultMin (long: 10, 11), defaultMax (long: 12, 13),
 * overrideMinEnabled, overrideMaxEnabled, overrideMinTarget, overrideMaxTarget, audienceValue (long:
 * 18, 19), segments ]`, at 21 the subclass's extra int (0 for a class without one) and at 22 the
 * order in the fx stack. Each long is read from its low word only (11, 13, 19), as in Flash.
 * Variable ids: `[ override min, override max, audience ]`.
 *
 * The dialog is 1.45 times as wide and has a furni / user source type selector in its header (int
 * param 0). `validate` refuses a value range whose maximum is not above its minimum, for the
 * categories that have one.
 *
 * The form is the editor state (always sanitised, as in Flash) plus what the presets hold on their
 * own and `currentState()` applies on top: the value range's two number inputs and the two override
 * rows (checkbox + variable picker, whose target is the row's source type).
 */
import { IWiredVariable, VariableExtraSourceTypes } from '@nitrodevco/nitro-packets';

import { pushIntAsLong } from '../../../common/WiredUtil';
import { createVariablePickerState, finalizePickerSelection, WiredVariablePickerState } from '../../../common/WiredVariablePickerModel';
import { WIRED_SOURCE_FURNI, WIRED_SOURCE_USER, WiredElementDefinition } from '../../../WiredElement';
import type { WiredTriggerable } from '../../../WiredTriggerable';
import { VariableFxAudience } from './model/VariableFxEditorEnums';
import { variableFxCategoryUsesValueRange, variableFxRendererSupportsSegments } from './model/VariableFxEditorMetadata';
import { createVariableFxState, sanitizeVariableFxState, variableFxCurrentStyle, variableFxSegmentRendererId, VariableFxState } from './model/VariableFxState';

export const VARIABLE_FX_WIDTH_MODIFIER = 1.45;

/** Furni or users. */
export const VARIABLE_FX_SOURCE_TYPES: readonly number[] = [ WIRED_SOURCE_FURNI, WIRED_SOURCE_USER ];

export const VARIABLE_FX_OVERRIDE_MIN = 0;
export const VARIABLE_FX_OVERRIDE_MAX = 1;

/** One override row: its checkbox and its picker (the picker's target is the row's source type). */
export interface VariableFxOverrideRow {
    enabled: boolean;
    picker: WiredVariablePickerState;
}

export interface VariableFxForm {
    state: VariableFxState;
    /** The value range's two number inputs. */
    rangeMin: number;
    rangeMax: number;
    overrideMin: VariableFxOverrideRow;
    overrideMax: VariableFxOverrideRow;
    /** The pickers are re-initialised from it when the source type changes. */
    roomVariables: readonly IWiredVariable[] | undefined;
}

/** What a subclass adds. */
export interface VariableFxAddonOptions {
    code: number;
    categoryId: number;
    /** The int param at 21. */
    extraIntParam?: 'subRendererId' | 'iconAlignment';
    /** The number display keeps its icon in the string param. */
    iconStringParam?: boolean;
}

/** The row's selector: the box's source type or global. */
export const variableFxOverrideSourceTypes = (sourceType: number): readonly number[] =>
    (sourceType === WIRED_SOURCE_FURNI) ? [ WIRED_SOURCE_FURNI, VariableExtraSourceTypes.GLOBAL_SOURCE ] : [ WIRED_SOURCE_USER, VariableExtraSourceTypes.GLOBAL_SOURCE ];

export const variableFxOverrideFilter = (variable: IWiredVariable): boolean => variable.hasValue && !variable.requiresExecutionContext;

const initOverrideRow = (variables: readonly IWiredVariable[] | undefined, state: VariableFxState, kind: number): VariableFxOverrideRow => {
    const isMin = kind === VARIABLE_FX_OVERRIDE_MIN;

    return {
        enabled: isMin ? state.overrideMinEnabled : state.overrideMaxEnabled,
        picker: createVariablePickerState(variables, isMin ? state.overrideMinVariableId : state.overrideMaxVariableId, isMin ? state.overrideMinTarget : state.overrideMaxTarget),
    };
};

/** The rows re-read from the state while the section shows. */
const refreshOverrideRows = (form: VariableFxForm): VariableFxForm => {
    if (!variableFxCategoryUsesValueRange(form.state.categoryId)) return form;

    return {
        ...form,
        overrideMin: initOverrideRow(form.roomVariables, form.state, VARIABLE_FX_OVERRIDE_MIN),
        overrideMax: initOverrideRow(form.roomVariables, form.state, VARIABLE_FX_OVERRIDE_MAX),
    };
};

/**
 * Applies the visualization rules to a state: a hidden or disabled dropdown writes nothing, except
 * that a shown but disabled segments dropdown clears the segments and a hidden or disabled icon
 * dropdown clears the icon.
 */
export const applyVariableFxVisualizationRules = (state: VariableFxState): VariableFxState => {
    const style = variableFxCurrentStyle(state);
    const segmentsDisabled = !variableFxRendererSupportsSegments(variableFxSegmentRendererId(state));

    return {
        ...state,
        segments: segmentsDisabled ? 0 : state.segments,
        icon: style.supportsIcon ? state.icon : '',
    };
};

/**
 * The rows' values, while the section shows. A selection the room's list no longer has is written as
 * none.
 */
const applyOverrideRows = (form: VariableFxForm, state: VariableFxState): VariableFxState => {
    if (!variableFxCategoryUsesValueRange(state.categoryId)) return state;

    return {
        ...state,
        overrideMinEnabled: form.overrideMin.enabled,
        overrideMinTarget: form.overrideMin.picker.target,
        overrideMinVariableId: finalizePickerSelection(form.roomVariables, form.overrideMin.picker),
        overrideMaxEnabled: form.overrideMax.enabled,
        overrideMaxTarget: form.overrideMax.picker.target,
        overrideMaxVariableId: finalizePickerSelection(form.roomVariables, form.overrideMax.picker),
    };
};

/** The two inputs, while the section shows. */
const applyValueRange = (form: VariableFxForm, state: VariableFxState): VariableFxState =>
    variableFxCategoryUsesValueRange(state.categoryId) ? { ...state, defaultMinValue: form.rangeMin, defaultMaxValue: form.rangeMax } : state;

/** Every preset applied to the state, then sanitised. */
export const currentVariableFxState = (form: VariableFxForm): VariableFxState =>
    sanitizeVariableFxState(applyOverrideRows(form, applyValueRange(form, applyVariableFxVisualizationRules(form.state))));

/** A dropdown of the visualization section changed. */
export const changeVariableFxVisualization = (form: VariableFxForm, patch: Partial<VariableFxState>): VariableFxForm => ({
    ...form,
    state: sanitizeVariableFxState(applyVariableFxVisualizationRules({ ...form.state, ...patch })),
});

export const changeVariableFxValueRange = (form: VariableFxForm, rangeMin: number, rangeMax: number): VariableFxForm => {
    const next = { ...form, rangeMin, rangeMax };

    return { ...next, state: sanitizeVariableFxState(applyValueRange(next, form.state)) };
};

/** The show mode, the update mask, the duration, the hover flag or a plain audience changed. */
export const changeVariableFxVisibility = (form: VariableFxForm, patch: Partial<Pick<VariableFxState, 'visibility' | 'showMode' | 'showOnMouseHover' | 'updateMask' | 'showDuration'>>): VariableFxForm => ({
    ...form,
    state: sanitizeVariableFxState({ ...form.state, ...patch }),
});

/** The audience popup's save. */
export const saveVariableFxAudienceVariable = (form: VariableFxForm, variableId: string, withValue: boolean, value: number): VariableFxForm => ({
    ...form,
    state: sanitizeVariableFxState({
        ...form.state,
        visibility: withValue ? VariableFxAudience.HAS_VARIABLE_VALUE : VariableFxAudience.HAS_VARIABLE,
        audienceVariableId: variableId,
        audienceVariableValue: withValue ? value : 0,
    }),
});

/** An override row's checkbox, picker or source type changed. */
export const changeVariableFxOverrideRow = (form: VariableFxForm, kind: number, row: VariableFxOverrideRow): VariableFxForm => {
    const next = (kind === VARIABLE_FX_OVERRIDE_MIN) ? { ...form, overrideMin: row } : { ...form, overrideMax: row };

    return { ...next, state: sanitizeVariableFxState(applyOverrideRows(next, form.state)) };
};

/** The header's source type selector. */
export const setVariableFxSourceType = (form: VariableFxForm, sourceType: number): VariableFxForm =>
    refreshOverrideRows({ ...form, state: sanitizeVariableFxState({ ...form.state, sourceType }) });

const readIntParams = (params: number[], state: VariableFxState, options: VariableFxAddonOptions): VariableFxState => {
    // As in AS3: a missing entry reads as 0 for an int field, while `param != 0` is true for one.
    const int = (index: number): number => params[index] ?? 0;
    const flag = (index: number): boolean => params[index] !== 0;

    const next: VariableFxState = {
        ...state,
        sourceType: int(0),
        visibility: int(1),
        showMode: int(2),
        updateMask: int(3),
        showOnMouseHover: flag(4),
        showDuration: int(5),
        styleId: int(6),
        colorId: int(7),
        widthId: int(8),
        rendererId: int(9),
        defaultMinValue: int(11),
        defaultMaxValue: int(13),
        overrideMinEnabled: flag(14),
        overrideMaxEnabled: flag(15),
        overrideMinTarget: int(16),
        overrideMaxTarget: int(17),
        audienceVariableValue: int(19),
        segments: int(20),
        stackOrder: int(22),
    };

    if (options.extraIntParam === 'subRendererId') next.subRendererId = int(21);
    if (options.extraIntParam === 'iconAlignment') next.iconAlignment = int(21);

    return next;
};

const writeIntParams = (state: VariableFxState, options: VariableFxAddonOptions): number[] => {
    const params: number[] = [
        state.sourceType,
        state.visibility,
        state.showMode,
        state.updateMask,
        state.showOnMouseHover ? 1 : 0,
        state.showDuration,
        state.styleId,
        state.colorId,
        state.widthId,
        state.rendererId,
    ];

    pushIntAsLong(params, state.defaultMinValue);
    pushIntAsLong(params, state.defaultMaxValue);
    params.push(state.overrideMinEnabled ? 1 : 0);
    params.push(state.overrideMaxEnabled ? 1 : 0);
    params.push(state.overrideMinTarget);
    params.push(state.overrideMaxTarget);
    pushIntAsLong(params, state.audienceVariableValue);
    params.push(state.segments);

    if (options.extraIntParam === 'subRendererId') params.push(state.subRendererId);
    else if (options.extraIntParam === 'iconAlignment') params.push(state.iconAlignment);
    else params.push(0);

    params.push(state.stackOrder);

    return params;
};

const createVariableFxForm = (triggerable: WiredTriggerable, options: VariableFxAddonOptions): VariableFxForm => {
    const roomVariables = triggerable.wiredContext.roomVariablesList?.variables;
    const state = sanitizeVariableFxState({
        ...readIntParams(triggerable.intParams, createVariableFxState(options.categoryId), options),
        icon: options.iconStringParam ? triggerable.stringParam : '',
        overrideMinVariableId: triggerable.variableIds[0] ?? '',
        overrideMaxVariableId: triggerable.variableIds[1] ?? '',
        audienceVariableId: triggerable.variableIds[2] ?? '',
    });

    return {
        state,
        rangeMin: state.defaultMinValue,
        rangeMax: state.defaultMaxValue,
        overrideMin: initOverrideRow(roomVariables, state, VARIABLE_FX_OVERRIDE_MIN),
        overrideMax: initOverrideRow(roomVariables, state, VARIABLE_FX_OVERRIDE_MAX),
        roomVariables,
    };
};

/** One subclass. */
export const createVariableFxAddon = (options: VariableFxAddonOptions): WiredElementDefinition<VariableFxForm> => ({
    holder: 'addon',
    allowScrolling: true,
    code: options.code,
    widthModifier: VARIABLE_FX_WIDTH_MODIFIER,
    createForm: triggerable => createVariableFxForm(triggerable, options),
    readIntParams: form => writeIntParams(currentVariableFxState(form), options),
    readVariableIds: (form) => {
        const state = currentVariableFxState(form);

        return [ state.overrideMinVariableId, state.overrideMaxVariableId, state.audienceVariableId ];
    },
    readStringParam: form => (options.iconStringParam ? currentVariableFxState(form).icon : ''),
    validate: (form, ctx) => {
        const state = form.state;

        if (variableFxCategoryUsesValueRange(state.categoryId) && (state.defaultMaxValue <= state.defaultMinValue)) return ctx.localize('wiredfurni.error.variable_fx.value_range');

        return null;
    },
    headerSourceTypeSelector: {
        options: () => [ ...VARIABLE_FX_SOURCE_TYPES ],
        get: form => form.state.sourceType,
        set: setVariableFxSourceType,
    },
});
