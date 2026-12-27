/**
 * Progresses one of the room's achievements for the selected users, by a number or by a variable's
 * value (`PROGRESS_ACHIEVEMENT`).
 *
 * As in Flash, this element has no `code` (-1) and answers to `PROGRESS_ACHIEVEMENT` as its
 * `negativeCode`; the registry finds it the same way.
 *
 * String param: the achievement's name, one of `WiredEnvironment.achievements`. Int params: `[ mode,
 * option, value, target ]`. The mode is 1 or 0 (`progress_achievement.mode.<n>`), then the
 * value-or-variable section: option 0 uses `value`, 1 a variable of the merged source `target`
 * (furni, users, global or context). Variable ids: `[ that variable ]`.
 *
 * The form keeps the selected achievement's name. A name that is not in the room's list shows no
 * selection. Flash would then save no name; here the box keeps the one it had until another is
 * picked.
 */
import { finalizePickerSelection, setPickerTarget } from '../../common/WiredVariablePickerModel';
import { createValueOrVariableState, type WiredValueOrVariableState } from '../../common/WiredVariableSections';
import { type WiredElementDefinition } from '../../WiredElement';
import { getWiredInt, getWiredRoomVariables } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { VARIABLE_REFERENCE_CUSTOM_SOURCES } from './ActionVariableReference';

export const PROGRESS_ACHIEVEMENT_SCORE_MAX = 2147483647;

export interface ProgressAchievementActionForm {
    achievementName: string;
    mode: number;
    score: WiredValueOrVariableState;
}

export const progressAchievementAction: WiredElementDefinition<ProgressAchievementActionForm> = {
    holder: 'action',
    code: -1,
    negativeCode: ActionTypeCodes.PROGRESS_ACHIEVEMENT,
    forceHidePickFurniInstructions: true,
    createForm: (triggerable, ctx) => ({
        achievementName: ctx.achievementsInRoom.includes(triggerable.stringParam) ? triggerable.stringParam : '',
        mode: getWiredInt(triggerable, 0),
        score: createValueOrVariableState(
            getWiredRoomVariables(triggerable),
            triggerable.variableIds[0] ?? '',
            getWiredInt(triggerable, 3),
            getWiredInt(triggerable, 1),
            getWiredInt(triggerable, 2),
        ),
    }),
    readIntParams: form => [ form.mode, form.score.option, form.score.value, form.score.picker.target ],
    readStringParam: form => form.achievementName,
    readVariableIds: (form, ctx) => [ finalizePickerSelection(ctx.roomVariables, form.score.picker) ],
    mergedSelections: [ [ 0, 1 ] ],
    getMergedType: form => form.score.picker.target,
    setMergedType: (form, _id, sourceType) => ({ ...form, score: { ...form.score, picker: setPickerTarget(form.score.picker, sourceType) } }),
    getCustomSourcesForMergedType: () => VARIABLE_REFERENCE_CUSTOM_SOURCES,
    hasCustomTypePicker: () => true,
};
