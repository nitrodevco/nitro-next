/**
 * Progresses a task of a reward track for the selected users, by a number or by a variable's value
 * (`PROGRESS_REWARD_TRACK`).
 *
 * String param: `<track id>\t<task id>` (each at most 100 of `a-zA-Z0-9_`). Int params: `[ add to
 * existing score, option, value, target ]`. The flag, then the value-or-variable section: option 0
 * uses `value` (1 or more), 1 a variable of the merged source `target`. Variable ids: `[ that
 * variable ]`. A box saved with a value opens with no variable. Its input sources are always shown.
 */
import { finalizePickerSelection, setPickerTarget } from '../../common/WiredVariablePickerModel';
import { createValueOrVariableState, VALUE_OR_VARIABLE_OPTION_VALUE, type WiredValueOrVariableState } from '../../common/WiredVariableSections';
import { type WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt, getWiredRoomVariables, getWiredString } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { VARIABLE_REFERENCE_CUSTOM_SOURCES, WIRED_VARIABLE_ID_NONE } from './ActionVariableReference';

/** The track and task id fields. */
export const REWARD_TRACK_ID_MAX_LENGTH = 100;
export const REWARD_TRACK_ID_RESTRICT = 'a-zA-Z0-9_';
export const PROGRESS_REWARD_TRACK_SCORE_MIN = 1;
export const PROGRESS_REWARD_TRACK_SCORE_MAX = 2147483647;

export interface ProgressRewardTrackActionForm {
    trackId: string;
    taskId: string;
    addToExistingScore: boolean;
    score: WiredValueOrVariableState;
}

export const progressRewardTrackAction: WiredElementDefinition<ProgressRewardTrackActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.PROGRESS_REWARD_TRACK,
    advancedAlwaysVisible: true,
    forceHidePickFurniInstructions: true,
    createForm: (triggerable) => {
        const option = getWiredInt(triggerable, 1);

        return {
            trackId: getWiredString(triggerable, 0),
            taskId: getWiredString(triggerable, 1),
            addToExistingScore: getWiredBoolean(triggerable, 0),
            score: createValueOrVariableState(
                getWiredRoomVariables(triggerable),
                (option === VALUE_OR_VARIABLE_OPTION_VALUE) ? WIRED_VARIABLE_ID_NONE : (triggerable.variableIds[0] ?? ''),
                getWiredInt(triggerable, 3),
                option,
                getWiredInt(triggerable, 2),
            ),
        };
    },
    readIntParams: form => [ form.addToExistingScore ? 1 : 0, form.score.option, form.score.value, form.score.picker.target ],
    readStringParam: form => `${form.trackId}\t${form.taskId}`,
    readVariableIds: (form, ctx) => [ finalizePickerSelection(ctx.roomVariables, form.score.picker) ],
    mergedSelections: [ [ 0, 1 ] ],
    mergedSelectionTitle: () => 'wiredfurni.params.sources.merged.title.variables_reference',
    getMergedType: form => form.score.picker.target,
    setMergedType: (form, _id, sourceType) => ({ ...form, score: { ...form.score, picker: setPickerTarget(form.score.picker, sourceType) } }),
    getCustomSourcesForMergedType: () => VARIABLE_REFERENCE_CUSTOM_SOURCES,
    hasCustomTypePicker: () => true,
};
