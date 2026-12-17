/**
 * Build 140's `UnknownDefaultAddonType_4b76bd` (its presets `UnknownWiredUIPreset_cf70a8`, the condition
 * list, `_2b0b17`, one condition, and `_458af3`, the restrictions) - adds a button to the context menu of
 * furni or, with header type 1, of users, with who it is for and the variable conditions under which it
 * shows and can be pressed.
 *
 * String param: the button's id and its text, tab separated. Int params: the type, six conditions of
 * seven values - the first visibility condition, the first "enabled" one, the second visibility one and so
 * on, each `[ in use, mode, target, comparison, reference option, reference value, reference target ]` -
 * then the restrictions `[ floor furni, wall furni, users, pets, bots, which users, which pets ]`.
 * Variable ids: per condition `[ its variable, the reference's ]`. Merged sources are numbered the same
 * way, and all twelve are drawn by the conditions' own windows.
 */
import { type IWiredVariable, VariableExtraSourceTypes } from '@nitrodevco/nitro-packets';

import { WIRED_DROPDOWN_NO_SELECTION } from '../../common/expandableDropdown';
import { createVariablePickerState, finalizePickerSelection, getPickerSelectedVariable, setPickerTarget, type WiredVariablePickerState } from '../../common/WiredVariablePickerModel';
import { createValueOrVariableState, VALUE_OR_VARIABLE_OPTION_VALUE, valueOrVariableValidationError, type WiredValueOrVariableState } from '../../common/WiredVariableSections';
import { WIRED_SOURCE_FURNI, WIRED_SOURCE_USER, type WiredElementContext, type WiredElementDefinition } from '../../WiredElement';
import { getWiredInt, getWiredRoomVariables, getWiredString, type WiredTriggerable } from '../../WiredTriggerable';
import { AddonCodes } from './addonCodes';

export const CONTEXT_MENU_ID_MAX_LENGTH = 32;
export const CONTEXT_MENU_ID_RESTRICT = 'a-zA-Z_0-9 ';
export const CONTEXT_MENU_TEXT_MAX_LENGTH = 100;

/** Conditions per list, and lists: what decides whether the button shows (0) and whether it can be pressed (1). */
export const CONTEXT_MENU_LIST_CONDITIONS = 3;
export const CONTEXT_MENU_VISIBILITY_LIST = 0;
export const CONTEXT_MENU_ENABLED_LIST = 1;
const LISTS = 2;
const CONDITIONS = CONTEXT_MENU_LIST_CONDITIONS * LISTS;
/** Merged sources: a variable's and a reference's per condition. */
export const CONTEXT_MENU_SOURCES = CONDITIONS * 2;

/** Where the int params of the conditions start, how many each has, and where the restrictions start. */
const CONDITIONS_OFFSET = 1;
const CONDITION_PARAMS = 7;
const RESTRICTIONS_OFFSET = CONDITIONS_OFFSET + (CONDITIONS * CONDITION_PARAMS);

/** The header type that is for users. */
const TYPE_USERS = 1;

const GLOBAL_TARGET = Number(VariableExtraSourceTypes.GLOBAL_SOURCE);

/** The user sources: the box's own, and the clicked user, which only the users' menu has. */
const USER_SOURCE_DEFAULT = 0;
const USER_SOURCE_CLICKED = 11;

export const CONTEXT_MENU_MODE_EXISTS = 0;
export const CONTEXT_MENU_MODE_ABSENT = 1;
export const CONTEXT_MENU_MODE_MATCHES = 2;

/** The comparisons, in the dropdown's order. */
export const CONTEXT_MENU_COMPARISONS = [ { id: 0, label: '<' }, { id: 3, label: '<=' }, { id: 1, label: '=' }, { id: 4, label: '!=' }, { id: 5, label: '>=' }, { id: 2, label: '>' } ];
const COMPARISON_EQUAL = 1;

/** The "which users" and "which pets" dropdowns, in their order. */
export const CONTEXT_MENU_USER_RESTRICTIONS = [ { id: 0, key: 'everyone' }, { id: 1, key: 'team' }, { id: 4, key: 'other_teams' }, { id: 2, key: 'others' }, { id: 3, key: 'me' } ];
export const CONTEXT_MENU_PET_RESTRICTIONS = [ { id: 0, key: 'all' }, { id: 1, key: 'mine' }, { id: 2, key: 'others' } ];

export interface ContextMenuCondition {
    enabled: boolean;
    mode: number;
    comparison: number;
    picker: WiredVariablePickerState;
    reference: WiredValueOrVariableState;
}

export interface ContextMenuAddonForm {
    type: number;
    id: string;
    text: string;
    /** In the int params' order; `contextMenuConditionIndex` finds one of a list. */
    conditions: ContextMenuCondition[];
    floorFurni: boolean;
    wallFurni: boolean;
    users: boolean;
    pets: boolean;
    bots: boolean;
    userRestriction: number;
    petRestriction: number;
}

/** Where a list's condition is in the form, and (doubled) its first merged source and variable id. */
export const contextMenuConditionIndex = (list: number, position: number): number => (position * LISTS) + list;

/** `unk_27602b` - the button's id as it is typed: spaces become underscores, all lower case. */
export const normalizeContextMenuId = (text: string): string => text.split(' ').join('_').toLowerCase();

export const isContextMenuForUsers = (form: ContextMenuAddonForm): boolean => form.type === TYPE_USERS;

/** The targets a condition's variable may have: no furni in the users' menu. */
export const contextMenuTargets = (type: number): number[] => ((type === TYPE_USERS) ? [ GLOBAL_TARGET, WIRED_SOURCE_USER ] : [ GLOBAL_TARGET, WIRED_SOURCE_FURNI, WIRED_SOURCE_USER ]);

/** The variables a condition and its reference may use. */
export const contextMenuVariableFilter = (variable: IWiredVariable): boolean => !variable.requiresExecutionContext;

const matchesValue = (condition: ContextMenuCondition): boolean => condition.mode === CONTEXT_MENU_MODE_MATCHES;

const withTarget = (picker: WiredVariablePickerState, targets: readonly number[]): WiredVariablePickerState => (targets.includes(picker.target) ? picker : setPickerTarget(picker, targets[0]));

/** A condition held to the targets of the box's type; one it no longer offers becomes the first. */
const fitCondition = (condition: ContextMenuCondition, targets: readonly number[]): ContextMenuCondition =>
    ({ ...condition, picker: withTarget(condition.picker, targets), reference: { ...condition.reference, picker: withTarget(condition.reference.picker, targets) } });

const readCondition = (triggerable: WiredTriggerable, index: number): ContextMenuCondition => {
    const variables = getWiredRoomVariables(triggerable);
    const param = (place: number) => getWiredInt(triggerable, CONDITIONS_OFFSET + (index * CONDITION_PARAMS) + place);
    const variableId = (place: number) => triggerable.variableIds[(index * 2) + place] ?? '';

    return {
        enabled: param(0) !== 0,
        mode: param(1),
        comparison: param(3),
        picker: createVariablePickerState(variables, variableId(0), param(2)),
        reference: createValueOrVariableState(variables, variableId(1), param(6), param(4), param(5)),
    };
};

/** `reset` - a condition taken out of its list, or about to be put in: any user variable, existing. */
export const resetContextMenuCondition = (type: number, variables: readonly IWiredVariable[], enabled: boolean): ContextMenuCondition => {
    const targets = contextMenuTargets(type);

    return {
        enabled,
        mode: CONTEXT_MENU_MODE_EXISTS,
        comparison: COMPARISON_EQUAL,
        picker: createVariablePickerState(variables, '', targets.includes(WIRED_SOURCE_USER) ? WIRED_SOURCE_USER : targets[0]),
        reference: createValueOrVariableState(variables, '', GLOBAL_TARGET, VALUE_OR_VARIABLE_OPTION_VALUE, 0),
    };
};

/** The text of a condition's row: `level exists`, `level > 3`; "edit condition" until it has a variable. */
export const contextMenuConditionSummary = ({ mode, comparison, picker, reference }: ContextMenuCondition, ctx: WiredElementContext): string => {
    const selected = getPickerSelectedVariable(ctx.roomVariables, picker);

    if (!selected) return ctx.localize('wiredfurni.predicate.edit');

    if (mode !== CONTEXT_MENU_MODE_MATCHES) return `${selected.variableName} ${ctx.localize((mode === CONTEXT_MENU_MODE_EXISTS) ? 'wiredfurni.predicate.exists' : 'wiredfurni.predicate.absent')}`;

    const operand = (reference.option === VALUE_OR_VARIABLE_OPTION_VALUE) ? String(reference.value) : (getPickerSelectedVariable(ctx.roomVariables, reference.picker)?.variableName ?? '?');

    return `${selected.variableName} ${CONTEXT_MENU_COMPARISONS.find(({ id }) => id === comparison)?.label ?? ''} ${operand}`;
};

const conditionError = (condition: ContextMenuCondition, ctx: WiredElementContext): string | null => {
    if (!condition.enabled) return null;

    const selected = getPickerSelectedVariable(ctx.roomVariables, condition.picker);

    if (!selected || !contextMenuVariableFilter(selected) || (matchesValue(condition) && !selected.hasValue)) return ctx.localize('wiredfurni.error.context_menu.invalid_predicate');

    if (!matchesValue(condition)) return null;

    const error = valueOrVariableValidationError(condition.reference, true, false, ctx.roomVariables, contextMenuVariableFilter);

    return error && ctx.localize(error.key);
};

/** The conditions as the build checks them: the visibility list, then the other. */
const firstConditionError = ({ conditions }: ContextMenuAddonForm, ctx: WiredElementContext): string | null => {
    for (let list = 0; list < LISTS; list++) {
        for (let position = 0; position < CONTEXT_MENU_LIST_CONDITIONS; position++) {
            const error = conditionError(conditions[contextMenuConditionIndex(list, position)], ctx);

            if (error !== null) return error;
        }
    }

    return null;
};

/** The condition and half (its variable 0, the reference 1) a merged source belongs to. */
const sourceOwner = (id: number): { index: number; isReference: boolean } => ({ index: Math.trunc(id / 2), isReference: (id % 2) === 1 });

const selectedOption = (options: readonly { id: number }[], id: number): number => (options.some(option => option.id === id) ? id : WIRED_DROPDOWN_NO_SELECTION);

export const contextMenuAddon: WiredElementDefinition<ContextMenuAddonForm> = {
    holder: 'addon',
    code: AddonCodes.CONTEXT_MENU,
    createForm: (triggerable) => {
        const type = getWiredInt(triggerable, 0);
        const targets = contextMenuTargets(type);
        const restriction = (place: number) => getWiredInt(triggerable, RESTRICTIONS_OFFSET + place);

        return {
            type,
            id: normalizeContextMenuId(getWiredString(triggerable, 0)),
            text: getWiredString(triggerable, 1),
            conditions: Array.from({ length: CONDITIONS }, (_, index) => fitCondition(readCondition(triggerable, index), targets)),
            floorFurni: restriction(0) !== 0,
            wallFurni: restriction(1) !== 0,
            users: restriction(2) !== 0,
            pets: restriction(3) !== 0,
            bots: restriction(4) !== 0,
            userRestriction: selectedOption(CONTEXT_MENU_USER_RESTRICTIONS, restriction(5)),
            petRestriction: selectedOption(CONTEXT_MENU_PET_RESTRICTIONS, restriction(6)),
        };
    },
    readIntParams: form => [
        form.type,
        ...form.conditions.flatMap(({ enabled, mode, picker, comparison, reference }) => [ enabled ? 1 : 0, mode, picker.target, comparison, reference.option, reference.value, reference.picker.target ]),
        ...[ form.floorFurni, form.wallFurni, form.users, form.pets, form.bots ].map(selected => (selected ? 1 : 0)),
        form.userRestriction,
        form.petRestriction,
    ],
    readVariableIds: (form, ctx) => form.conditions.flatMap(({ picker, reference }) => [ finalizePickerSelection(ctx.roomVariables, picker), finalizePickerSelection(ctx.roomVariables, reference.picker) ]),
    readStringParam: form => `${form.id}\t${form.text}`,
    validate: (form, ctx) => {
        if ((form.id.length > 0) && !/^\w{1,32}$/.test(form.id)) return ctx.localize('wiredfurni.error.context_menu.invalid_id');

        if (((form.id.length > 0) && (form.text.trim().length === 0)) || (form.text.length > CONTEXT_MENU_TEXT_MAX_LENGTH) || /[\t\r\n]/.test(form.text)) return ctx.localize('wiredfurni.error.context_menu.invalid_text');

        return firstConditionError(form, ctx);
    },
    widthModifier: 1.2,
    allowScrolling: true,
    headerSourceTypeSelector: {
        options: () => [ WIRED_SOURCE_FURNI, WIRED_SOURCE_USER ],
        get: form => form.type,
        set: (form, type) => ({ ...form, type, conditions: form.conditions.map(condition => fitCondition(condition, contextMenuTargets(type))) }),
    },
    // `unk_ae7830`: the box's own user, and in the users' menu the clicked one.
    adjustTriggerable: (form, triggerable) => {
        const isForUsers = isContextMenuForUsers(form);
        const { allowedUserSources } = triggerable.inputSourcesConf;
        const isConditionSource = (_: unknown, index: number) => index < CONTEXT_MENU_SOURCES;

        return {
            inputSourcesConf: {
                ...triggerable.inputSourcesConf,
                allowedUserSources: allowedUserSources.map((sources, index) => (isConditionSource(sources, index) ? (isForUsers ? [ USER_SOURCE_DEFAULT, USER_SOURCE_CLICKED ] : [ USER_SOURCE_DEFAULT ]) : sources)),
            },
            userSourceTypes: isForUsers ? triggerable.userSourceTypes : triggerable.userSourceTypes.map((source, index) => (isConditionSource(source, index) ? USER_SOURCE_DEFAULT : source)),
        };
    },
    mergedSelections: Array.from({ length: CONTEXT_MENU_SOURCES }, (_, id): [ number, number ] => [ id, id ]),
    mergedSourceOptions: form => contextMenuTargets(form.type),
    hasCustomTypePicker: () => true,
    getMergedType: (form, id) => {
        const { index, isReference } = sourceOwner(id);
        const { picker, reference } = form.conditions[index];

        return (isReference ? reference.picker : picker).target;
    },
    setMergedType: (form, id, sourceType) => {
        const { index, isReference } = sourceOwner(id);
        const condition = form.conditions[index];
        const next = isReference
            ? { ...condition, reference: { ...condition.reference, picker: setPickerTarget(condition.reference.picker, sourceType) } }
            : { ...condition, picker: setPickerTarget(condition.picker, sourceType) };

        return { ...form, conditions: form.conditions.with(index, next) };
    },
    isInputSourceDisabled: (form, id) => {
        const { index, isReference } = sourceOwner(id);
        const condition = form.conditions[index];

        return !condition.enabled || (isReference && !matchesValue(condition));
    },
};
