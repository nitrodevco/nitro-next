/**
 * Creates a variable that mirrors another one under a new name: same target, availability and flags
 * as its source (`wf_var_echo`).
 *
 * String param: the variable name. Variable ids: `[ source variable ]`. The source is any furni,
 * user, global or context variable that does not require an execution context, the ones made by
 * variable furni included. Picking a source fills the name with the source's flat name while the
 * name is empty or still the previous source's flat name. The created variable's target is the
 * picker's.
 */
import { IWiredVariable, VariableExtraSourceTypes } from '@nitrodevco/nitro-packets';

import { findVariableById, flatVariableName } from '../../common/WiredUtil';
import { createVariablePickerState, finalizePickerSelection, getPickerSelectedVariable, WiredVariablePickerState } from '../../common/WiredVariablePickerModel';
import { WIRED_SOURCE_FURNI, WIRED_SOURCE_USER } from '../../WiredElement';
import { getWiredRoomVariables } from '../../WiredTriggerable';
import { VariableCodes } from './variableCodes';
import { createVariableElementForm, readVariableName, WiredVariableElementDefinition, WiredVariableElementForm } from './VariableElement';

export const ECHO_VARIABLE_SOURCE_TYPES: readonly number[] = [ WIRED_SOURCE_FURNI, WIRED_SOURCE_USER, VariableExtraSourceTypes.GLOBAL_SOURCE, VariableExtraSourceTypes.CONTEXT_SOURCE ];

export const echoVariableFilter = (variable: IWiredVariable): boolean => !variable.requiresExecutionContext;

export interface EchoVariableForm extends WiredVariableElementForm {
    picker: WiredVariablePickerState;
    /** The source picked last, whose flat name the name field may still hold. */
    lastVariable: IWiredVariable | null;
}

/** The picker moved to `variable`. */
export const selectEchoVariableSource = (form: EchoVariableForm, picker: WiredVariablePickerState, variable: IWiredVariable | null): EchoVariableForm => {
    const name = readVariableName(form);
    // Flash compares the raw flat name with the field's normalised text, so a source whose name has capitals is never followed.
    const followsSource = (name.length === 0) || ((form.lastVariable !== null) && (flatVariableName(form.lastVariable) === name));

    return {
        ...form,
        picker,
        name: followsSource ? ((variable === null) ? '' : flatVariableName(variable)) : form.name,
        lastVariable: variable,
    };
};

export const echoVariable: WiredVariableElementDefinition<EchoVariableForm> = {
    holder: 'variable',
    code: VariableCodes.ECHO_VARIABLE,
    createForm: (triggerable) => {
        const variables = getWiredRoomVariables(triggerable);
        const variableId = triggerable.variableIds[0] ?? '';
        const variable = findVariableById(variables, variableId);
        const picker = createVariablePickerState(variables, variableId, (variable !== null) ? Number(variable.variableTarget) : WIRED_SOURCE_USER);

        return {
            ...createVariableElementForm(triggerable.stringParam),
            picker,
            lastVariable: getPickerSelectedVariable(variables, picker),
        };
    },
    readStringParam: readVariableName,
    readVariableIds: (form, ctx) => [ finalizePickerSelection(ctx.roomVariables, form.picker) ],
    initialVariableName: form => form.initialVariableName,
    variableType: form => form.picker.target,
};
