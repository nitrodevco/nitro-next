/**
 * Build 140's `UnknownDefaultActionType_85751c` - darkens the room for the selected users, with a light
 * around a furni or a user, or turns the darkness off.
 *
 * Int params: `[ action, amount option, value, target, radius option, value, target, shape, edge,
 * transition, the light follows a user ]`; variable ids: `[ the amount's, the radius' ]`. Merged
 * sources 0 and 1 are the two variables', 2 is the light's target. Turning it off (action 1) greys the
 * light's settings and its target.
 */
import { finalizePickerSelection, setPickerTarget } from '../../common/WiredVariablePickerModel';
import { createValueOrVariableState, VALUE_OR_VARIABLE_OPTION_VALUE, type WiredValueOrVariableState } from '../../common/WiredVariableSections';
import { WIRED_SOURCE_FURNI, WIRED_SOURCE_MERGED, WIRED_SOURCE_USER, type WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt, getWiredRoomVariables, type WiredTriggerable } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { VARIABLE_REFERENCE_CUSTOM_SOURCES, WIRED_VARIABLE_ID_NONE } from './ActionVariableReference';

/** The action that turns the darkness off. */
const TURN_OFF = 1;

/** `createValueOrVariableSection(0, ..., 0, 100)` - the darkness in percent - and `(1, ..., 1, 25)`, the light's radius in tiles. */
export const DARKNESS_AMOUNT_RANGE = { min: 0, max: 100 };
export const DARKNESS_RADIUS_RANGE = { min: 1, max: 25 };

/** The merged sources: the amount's variable, the radius' variable, the light's target. */
export const DARKNESS_AMOUNT_SOURCE = 0;
export const DARKNESS_RADIUS_SOURCE = 1;
const DARKNESS_TARGET_SOURCE = 2;

export interface SetDarknessActionForm {
    action: number;
    amount: WiredValueOrVariableState;
    radius: WiredValueOrVariableState;
    shape: number;
    edge: number;
    transition: number;
    targetIsUser: boolean;
}

/** The light's settings are greyed while the box turns the darkness off. */
export const isDarknessTurnedOff = (form: SetDarknessActionForm): boolean => form.action === TURN_OFF;

/** A section saved as option, value, target from int param `index` on; a typed number has no variable. */
const readSection = (triggerable: WiredTriggerable, index: number, variableIndex: number): WiredValueOrVariableState => {
    const option = getWiredInt(triggerable, index);
    const variableId = (option === VALUE_OR_VARIABLE_OPTION_VALUE) ? WIRED_VARIABLE_ID_NONE : (triggerable.variableIds[variableIndex] ?? '');

    return createValueOrVariableState(getWiredRoomVariables(triggerable), variableId, getWiredInt(triggerable, index + 2), option, getWiredInt(triggerable, index + 1));
};

const withTarget = (state: WiredValueOrVariableState, target: number): WiredValueOrVariableState => ({ ...state, picker: setPickerTarget(state.picker, target) });

export const setDarknessAction: WiredElementDefinition<SetDarknessActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.SET_DARKNESS,
    createForm: triggerable => ({
        action: getWiredInt(triggerable, 0),
        amount: readSection(triggerable, 1, 0),
        radius: readSection(triggerable, 4, 1),
        shape: getWiredInt(triggerable, 7),
        edge: getWiredInt(triggerable, 8),
        transition: getWiredInt(triggerable, 9),
        targetIsUser: getWiredBoolean(triggerable, 10),
    }),
    readIntParams: form => [
        form.action,
        form.amount.option,
        form.amount.value,
        form.amount.picker.target,
        form.radius.option,
        form.radius.value,
        form.radius.picker.target,
        form.shape,
        form.edge,
        form.transition,
        form.targetIsUser ? 1 : 0,
    ],
    readVariableIds: (form, ctx) => [ finalizePickerSelection(ctx.roomVariables, form.amount.picker), finalizePickerSelection(ctx.roomVariables, form.radius.picker) ],
    userSelectionTitle: () => 'wiredfurni.params.cinematic.viewers',
    mergedSelections: [ [ 0, 1 ], [ 1, 2 ], [ 2, 3 ] ],
    mergedSelectionTitle: id => ((id === DARKNESS_TARGET_SOURCE) ? 'wiredfurni.params.darkness.target' : 'wiredfurni.params.sources.merged.title.variables_reference'),
    getMergedType: (form, id) => {
        if (id === DARKNESS_TARGET_SOURCE) return form.targetIsUser ? WIRED_SOURCE_USER : WIRED_SOURCE_FURNI;

        return ((id === DARKNESS_AMOUNT_SOURCE) ? form.amount : form.radius).picker.target;
    },
    setMergedType: (form, id, sourceType) => {
        if (id === DARKNESS_TARGET_SOURCE) return { ...form, targetIsUser: sourceType === WIRED_SOURCE_USER };

        return (id === DARKNESS_AMOUNT_SOURCE) ? { ...form, amount: withTarget(form.amount, sourceType) } : { ...form, radius: withTarget(form.radius, sourceType) };
    },
    getCustomSourcesForMergedType: id => ((id === DARKNESS_TARGET_SOURCE) ? [] : VARIABLE_REFERENCE_CUSTOM_SOURCES),
    hasCustomTypePicker: id => (id !== DARKNESS_TARGET_SOURCE),
    // The two sections sit in the light's, which the same action greys.
    isInputSourceDisabled: (form, _id, sourceType) => (sourceType === WIRED_SOURCE_MERGED) && isDarknessTurnedOff(form),
    advancedAlwaysVisible: true,
    forceHidePickFurniInstructions: true,
};
