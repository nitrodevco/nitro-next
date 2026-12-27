/**
 * The base of `FURNI_WITH_VARIABLE` and `USERS_WITH_VARIABLE`: selects the furni or users that have
 * the chosen variable, optionally only those whose value compares as chosen to a reference, a typed
 * number or another variable.
 *
 * Variable ids: `[ variable, reference variable ]`, the first of the subclass's target
 * (`variableSource`: furni or users), the second from the value-or-variable section. Int params: `[
 * comparison, reference, value (as a long: high, low), reference target, same holder ]`. Same
 * holder is 1 when the reference is read on each holder itself. `reference` is 0 while
 * "select by value" is unchecked, otherwise the section's option + 1 (1 a typed value, 2 a
 * variable); the comparison ids are those of `WIRED_COMPARISON_OPERATORS`. The reference target is
 * merged source 0, whose type picker the section draws itself; it offers the global and context
 * sources besides furni and users.
 *
 * On opening, the reference is dropped when the box has none, or when the variable is gone or has no
 * value: the value becomes 0 and the reference variable none. For a box without a reference Flash
 * selects no radio option; the radio here starts on the typed value, the option a fresh radio group
 * selects.
 */
import { VariableExtraSourceTypes } from '@nitrodevco/nitro-packets';

import { intAsLong } from '../../common/WiredUtil';
import { createVariablePickerState, finalizePickerSelection, getPickerSelectedVariable, setPickerTarget, WiredVariablePickerState } from '../../common/WiredVariablePickerModel';
import { createValueOrVariableState, isValueOrVariableOnSameHolder, VALUE_OR_VARIABLE_OPTION_VALUE, WiredValueOrVariableState } from '../../common/WiredVariableSections';
import { WIRED_SOURCE_FURNI, WIRED_SOURCE_MERGED, WIRED_SOURCE_USER, WiredElementContext, WiredElementDefinition } from '../../WiredElement';
import { getWiredInt, getWiredRoomVariables } from '../../WiredTriggerable';
import { WIRED_VARIABLE_ID_NONE } from '../action/ActionVariableReference';

export const WITH_VARIABLE_VALUE_MIN = -2147483648;
export const WITH_VARIABLE_VALUE_MAX = 2147483647;

const REFERENCE_MERGED_ID = 0;

export interface WithVariableSelectorForm {
    picker: WiredVariablePickerState;
    /**
     * Whether the selected variable had a value when last picked; the reference section is disabled
     * without it.
     */
    variableHasValue: boolean;
    /** "Select by value". */
    selectByValue: boolean;
    comparison: number;
    reference: WiredValueOrVariableState;
}

const CUSTOM_SOURCES = [ Number(VariableExtraSourceTypes.GLOBAL_SOURCE), Number(VariableExtraSourceTypes.CONTEXT_SOURCE) ];

/** The merged source options for a box whose reference target is `target`. */
export const withVariableReferenceSourceOptions = (target: number, ctx: WiredElementContext): number[] => [
    WIRED_SOURCE_FURNI,
    WIRED_SOURCE_USER,
    ...CUSTOM_SOURCES.filter(source => ctx.configBoolean('wired.variables.context_visible') || (source !== Number(VariableExtraSourceTypes.CONTEXT_SOURCE)) || (target === source)),
];

/** Whether the comparison and the reference are enabled. */
export const isWithVariableValueSelectionEnabled = (form: WithVariableSelectorForm): boolean => form.variableHasValue && form.selectByValue;

/** Subclasses differ in the code and `variableSource`. */
export const createWithVariableSelector = (code: number, variableSource: number): WiredElementDefinition<WithVariableSelectorForm> => ({
    holder: 'selector',
    code,
    createForm: (triggerable) => {
        const variables = getWiredRoomVariables(triggerable);
        const picker = createVariablePickerState(variables, triggerable.variableIds[0] ?? '', variableSource);
        const variable = getPickerSelectedVariable(variables, picker);

        let referenceId = triggerable.variableIds[1] ?? '';
        let reference = getWiredInt(triggerable, 1);
        let value = getWiredInt(triggerable, 3);
        let selectByValue = true;

        if ((reference === 0) || !variable || !variable.hasValue) {
            referenceId = WIRED_VARIABLE_ID_NONE;
            value = 0;
            reference = 0;
            selectByValue = false;
        } else if (reference === 1) {
            referenceId = WIRED_VARIABLE_ID_NONE;
        } else {
            value = 0;
        }

        const target = getWiredInt(triggerable, 4);
        const option = (reference > 0) ? (reference - 1) : VALUE_OR_VARIABLE_OPTION_VALUE;

        return {
            picker,
            variableHasValue: !!variable && variable.hasValue,
            selectByValue,
            comparison: getWiredInt(triggerable, 0),
            reference: createValueOrVariableState(variables, referenceId, target, option, value, (triggerable.intParams.length > 5) && (getWiredInt(triggerable, 5) !== 0)),
        };
    },
    readIntParams: form => [
        form.comparison,
        form.selectByValue ? (form.reference.option + 1) : 0,
        ...intAsLong(form.reference.value),
        form.reference.picker.target,
        // "Same holder": the reference is read on each holder itself.
        (form.selectByValue && isValueOrVariableOnSameHolder(form.reference, variableSource)) ? 1 : 0,
    ],
    readVariableIds: (form, ctx) => [ finalizePickerSelection(ctx.roomVariables, form.picker), finalizePickerSelection(ctx.roomVariables, form.reference.picker) ],
    isInputSourceDisabled: (form, id, sourceType) => {
        if ((sourceType !== WIRED_SOURCE_MERGED) || (id !== REFERENCE_MERGED_ID)) return false;

        if (isValueOrVariableOnSameHolder(form.reference, variableSource)) return true;

        return !form.variableHasValue || !form.selectByValue;
    },
    mergedSelections: [ [ 0, 0 ] ],
    mergedSelectionTitle: () => 'wiredfurni.params.sources.merged.title.variables_reference',
    getMergedType: form => form.reference.picker.target,
    setMergedType: (form, _, sourceType) => ({ ...form, reference: { ...form.reference, picker: setPickerTarget(form.reference.picker, sourceType) } }),
    getCustomSourcesForMergedType: () => CUSTOM_SOURCES,
    hasCustomTypePicker: () => true,
    advancedAlwaysVisible: true,
    forceHidePickFurniInstructions: true,
});
