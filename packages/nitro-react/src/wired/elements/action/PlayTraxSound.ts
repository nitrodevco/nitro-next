/**
 * Build 140's `UnknownDefaultActionType_1da837` - plays one of a trax pack's nine samples to everyone
 * or to the selected users.
 *
 * Int params: `[ pack, option, value, target, pack source, audience ]` - the sample's number typed or
 * read from a variable (merged source 0), the pack the one picked here (0) or that of the furni source
 * (1), the audience everyone (0) or the user source (1). Variable ids: `[ the sample's variable ]`.
 */
import { finalizePickerSelection, setPickerTarget } from '../../common/WiredVariablePickerModel';
import { createValueOrVariableState, VALUE_OR_VARIABLE_OPTION_VALUE, type WiredValueOrVariableState } from '../../common/WiredVariableSections';
import { WIRED_SOURCE_FURNI, WIRED_SOURCE_USER, type WiredElementDefinition } from '../../WiredElement';
import { getWiredInt, getWiredRoomVariables } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { VARIABLE_REFERENCE_CUSTOM_SOURCES, WIRED_VARIABLE_ID_NONE } from './ActionVariableReference';

/** The pack source radio. */
export const TRAX_SOUND_CONFIGURED_PACK = 0;
export const TRAX_SOUND_CUSTOM_PACK = 1;

/** The audience radio. */
export const TRAX_SOUND_EVERYONE = 0;
export const TRAX_SOUND_CUSTOM_AUDIENCE = 1;

export interface PlayTraxSoundActionForm {
    pack: number;
    sample: WiredValueOrVariableState;
    packSource: number;
    audience: number;
}

/** "Use this sample": the previewed number typed into the field, from the pack picked here. */
export const withTraxSample = (form: PlayTraxSoundActionForm, value: number): PlayTraxSoundActionForm =>
    ({ ...form, sample: { ...form.sample, option: VALUE_OR_VARIABLE_OPTION_VALUE, value }, packSource: TRAX_SOUND_CONFIGURED_PACK });

export const playTraxSoundAction: WiredElementDefinition<PlayTraxSoundActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.PLAY_TRAX_SOUND,
    createForm: (triggerable) => {
        const option = getWiredInt(triggerable, 1);
        const variableId = (option === VALUE_OR_VARIABLE_OPTION_VALUE) ? WIRED_VARIABLE_ID_NONE : (triggerable.variableIds[0] ?? '');

        return {
            pack: getWiredInt(triggerable, 0),
            sample: createValueOrVariableState(getWiredRoomVariables(triggerable), variableId, getWiredInt(triggerable, 3), option, getWiredInt(triggerable, 2)),
            packSource: getWiredInt(triggerable, 4),
            audience: getWiredInt(triggerable, 5),
        };
    },
    readIntParams: form => [ form.pack, form.sample.option, form.sample.value, form.sample.picker.target, form.packSource, form.audience ],
    readVariableIds: (form, ctx) => [ (form.sample.option === VALUE_OR_VARIABLE_OPTION_VALUE) ? WIRED_VARIABLE_ID_NONE : finalizePickerSelection(ctx.roomVariables, form.sample.picker) ],
    furniSelectionTitle: () => 'wiredfurni.params.trax_sound.custom_pack',
    userSelectionTitle: () => 'wiredfurni.params.trax_sound.audience',
    mergedSelections: [ [ 1, 1 ] ],
    mergedSelectionTitle: () => 'wiredfurni.params.sources.merged.title.variables_reference',
    getMergedType: form => form.sample.picker.target,
    setMergedType: (form, _id, sourceType) => ({ ...form, sample: { ...form.sample, picker: setPickerTarget(form.sample.picker, sourceType) } }),
    getCustomSourcesForMergedType: () => VARIABLE_REFERENCE_CUSTOM_SOURCES,
    hasCustomTypePicker: () => true,
    isInputSourceDisabled: (form, _id, sourceType) => {
        if (sourceType === WIRED_SOURCE_FURNI) return form.packSource === TRAX_SOUND_CONFIGURED_PACK;

        return (sourceType === WIRED_SOURCE_USER) && (form.audience === TRAX_SOUND_EVERYONE);
    },
    forceHidePickFurniInstructions: true,
};
