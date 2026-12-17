/**
 * Build 140's `UnknownDefaultActionType_83f113` with its completion preset
 * (`UnknownWiredUIPreset_c5de72`) - shows a speech card of a furni or a user to the affected users, and
 * changes a variable of theirs when it goes.
 *
 * String param: the text. Int params: `[ the speaker is a user, disappears by itself, after ms, reveal
 * the text gradually, "Next" button, after ms, operator, operand option, operand value, operand target,
 * speaker side, when to change the variable ]` - the last a mask over `CINEMATIC_SPEECH_COMPLETIONS`.
 * Variable ids: `[ the viewer's variable, the operand's ]`. Merged source 0 is the speaker, 1 the
 * affected users, 2 the operand's variable.
 */
import type { IWiredVariable } from '@nitrodevco/nitro-packets';
import { WiredVariableTarget } from '@nitrodevco/nitro-packets';

import { createVariablePickerState, finalizePickerSelection, setPickerTarget, type WiredVariablePickerState } from '../../common/WiredVariablePickerModel';
import { createValueOrVariableState, VALUE_OR_VARIABLE_OPTION_VALUE, type WiredValueOrVariableState } from '../../common/WiredVariableSections';
import { WIRED_SOURCE_FURNI, WIRED_SOURCE_MERGED, WIRED_SOURCE_USER, type WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt, getWiredRoomVariables } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { VARIABLE_REFERENCE_CUSTOM_SOURCES } from './ActionVariableReference';
import { changeVariableOperatorRequiresOperand } from './ChangeVariable';
import { type CinematicSubjectForm, cinematicSubjectSources } from './cinematicSources';

/** `TextAreaParam(58, -1, 8, -1, 400, ...)`. */
export const CINEMATIC_SPEECH_MAX_LENGTH = 400;

export const CINEMATIC_SPEECH_NEXT_DELAY = { min: 0, max: 60000 };
export const CINEMATIC_SPEECH_TIMEOUT = { min: 1000, max: 60000 };

/** The bubble style of the message editor's preview. */
export const CINEMATIC_SPEECH_PREVIEW_STYLE = 211;

/** What can end a speech, in the order of the mask's bits. */
export const CINEMATIC_SPEECH_COMPLETIONS = [ 'next', 'timeout', 'replaced', 'wired', 'speaker_left' ];

/** The merged source of the operand's variable. */
export const CINEMATIC_SPEECH_OPERAND_SOURCE = 2;

/** The variable to change: one of a user's that can be written. */
export const cinematicSpeechVariableFilter = (variable: IWiredVariable): boolean => (Number(variable.variableTarget) === Number(WiredVariableTarget.User)) && variable.canWriteValue;

export interface ShowCinematicSpeechActionForm extends CinematicSubjectForm {
    message: string;
    /** What "Add placeholder" lists. */
    placeholderNames: string[];
    timeoutEnabled: boolean;
    timeout: number;
    reveal: boolean;
    nextEnabled: boolean;
    nextDelay: number;
    side: number;
    picker: WiredVariablePickerState;
    operator: number;
    operand: WiredValueOrVariableState;
    completions: number;
}

const subjectSources = cinematicSubjectSources<ShowCinematicSpeechActionForm>('wiredfurni.params.cinematic.speech.speakers');

export const showCinematicSpeechAction: WiredElementDefinition<ShowCinematicSpeechActionForm> = {
    ...subjectSources,
    holder: 'action',
    code: ActionTypeCodes.SHOW_CINEMATIC_SPEECH,
    createForm: (triggerable) => {
        const variables = getWiredRoomVariables(triggerable);

        return {
            subjectIsUser: getWiredBoolean(triggerable, 0),
            message: triggerable.stringParam,
            placeholderNames: triggerable.wiredContext.textPlaceholders?.placeholderNames ?? [],
            timeoutEnabled: getWiredBoolean(triggerable, 1),
            timeout: getWiredInt(triggerable, 2),
            reveal: getWiredBoolean(triggerable, 3),
            nextEnabled: getWiredBoolean(triggerable, 4),
            nextDelay: getWiredInt(triggerable, 5),
            operator: getWiredInt(triggerable, 6),
            operand: createValueOrVariableState(variables, triggerable.variableIds[1] ?? '', getWiredInt(triggerable, 9), getWiredInt(triggerable, 7), getWiredInt(triggerable, 8)),
            picker: createVariablePickerState(variables, triggerable.variableIds[0] ?? '', WIRED_SOURCE_USER),
            side: getWiredInt(triggerable, 10),
            completions: getWiredInt(triggerable, 11),
        };
    },
    readStringParam: form => form.message,
    readIntParams: form => [
        form.subjectIsUser ? 1 : 0,
        form.timeoutEnabled ? 1 : 0,
        form.timeout,
        form.reveal ? 1 : 0,
        form.nextEnabled ? 1 : 0,
        form.nextDelay,
        form.operator,
        changeVariableOperatorRequiresOperand(form.operator) ? form.operand.option : VALUE_OR_VARIABLE_OPTION_VALUE,
        form.operand.value,
        form.operand.picker.target,
        form.side,
        form.completions,
    ],
    readVariableIds: (form, ctx) => [ finalizePickerSelection(ctx.roomVariables, form.picker), finalizePickerSelection(ctx.roomVariables, form.operand.picker) ],
    mergedSelections: [ [ 0, 1 ], [ -1, 0 ], [ 1, 2 ] ],
    mergedSelectionTitle: id => ((id === CINEMATIC_SPEECH_OPERAND_SOURCE) ? 'wiredfurni.params.sources.merged.title.variables_reference' : subjectSources.mergedSelectionTitle(id)),
    getMergedType: (form, id) => ((id === CINEMATIC_SPEECH_OPERAND_SOURCE) ? form.operand.picker.target : subjectSources.getMergedType(form, id)),
    setMergedType: (form, id, sourceType) => ((id === CINEMATIC_SPEECH_OPERAND_SOURCE)
        ? { ...form, operand: { ...form.operand, picker: setPickerTarget(form.operand.picker, sourceType) } }
        : subjectSources.setMergedType(form, id, sourceType)),
    mergedSourceOptions: (form, id) => ((id === CINEMATIC_SPEECH_OPERAND_SOURCE) ? [ WIRED_SOURCE_FURNI, WIRED_SOURCE_USER, ...VARIABLE_REFERENCE_CUSTOM_SOURCES ] : subjectSources.mergedSourceOptions(form, id)),
    isInputSourceDisabled: (form, id, sourceType) => (sourceType === WIRED_SOURCE_MERGED) && (id === CINEMATIC_SPEECH_OPERAND_SOURCE) && !changeVariableOperatorRequiresOperand(form.operator),
    widthModifier: 1.5,
    allowScrolling: true,
};
