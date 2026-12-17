/**
 * `UnknownDefaultActionType_83f113.buildInputs` (build 140, "cinematic speech") - the text in the
 * message editor, how long the card stays, how it looks, and (folded) the variable of the viewers it
 * changes when it goes (`UnknownWiredUIPreset_c5de72`).
 */
import { RoomChatTypeEnum } from '@nitrodevco/nitro-api';

import { setWiredMergedSourceType } from '#base/commands';
import { CHANGE_VARIABLE_OPERATORS, changeVariableOperatorRequiresOperand, CINEMATIC_SPEECH_COMPLETIONS, CINEMATIC_SPEECH_MAX_LENGTH, CINEMATIC_SPEECH_NEXT_DELAY, CINEMATIC_SPEECH_OPERAND_SOURCE, CINEMATIC_SPEECH_PREVIEW_STYLE, CINEMATIC_SPEECH_TIMEOUT, cinematicSpeechVariableFilter, getMergedSourceOptions, getWiredRoomVariables, isCheckboxMaskBitSet, setCheckboxMaskBit, showCinematicSpeechAction, type ShowCinematicSpeechActionForm, WIRED_INT_MAX, WIRED_INT_MIN, type WiredElementView, type WiredElementViewProps } from '#base/wired';

import { WiredCheckboxGroup } from '../../kit/WiredCheckboxGroup';
import { WiredCheckboxOption } from '../../kit/WiredCheckboxOption';
import { WiredDropdown } from '../../kit/WiredDropdown';
import { WiredMessageEditor } from '../../kit/WiredMessageEditor';
import { WiredNumberInput } from '../../kit/WiredNumberInput';
import { WiredSection } from '../../kit/WiredSection';
import { WiredSimpleList } from '../../kit/WiredSimpleList';
import { useWiredStyle } from '../../kit/WiredStyleContext';
import { WiredText } from '../../kit/WiredText';
import { WiredUsageInfoSection } from '../../kit/WiredUsageInfoSection';
import { WiredValueOrVariableSection } from '../../kit/WiredValueOrVariableSection';
import { WiredVariablePicker } from '../../kit/WiredVariablePicker';

/** The text area's height and lines, the two delays' width and the operator dropdown's. */
const MESSAGE_HEIGHT = 58;
const MESSAGE_MAX_LINES = 8;
const DELAY_WIDTH = 65;
const OPERATOR_WIDTH = 100;

const SIDE_OPTIONS = [ 0, 1 ].map(id => ({ id, label: `\${wiredfurni.params.cinematic.speech.speaker_side.${id}}` }));

const CompletionSection = ({ form, setForm, triggerable, ctx }: WiredElementViewProps<ShowCinematicSpeechActionForm>) => {
    const { softTextColor } = useWiredStyle();
    const variables = getWiredRoomVariables(triggerable);

    return (
        <WiredSection
            title="${wiredfurni.params.cinematic.speech.completion}"
            collapsible
            defaultCollapsed
        >
            <WiredSimpleList>
                <WiredText
                    text="${wiredfurni.params.cinematic.speech.completion.info}"
                    color={softTextColor}
                />
                <WiredVariablePicker
                    variables={variables}
                    state={form.picker}
                    onChange={picker => setForm({ picker })}
                    filter={cinematicSpeechVariableFilter}
                    roomId={ctx.roomId}
                />
                <WiredSimpleList
                    vertical={false}
                    centerVertically
                >
                    <WiredDropdown
                        options={CHANGE_VARIABLE_OPERATORS}
                        selected={form.operator}
                        onSelect={operator => setForm({ operator })}
                        caption="${wiredfurni.params.variables.operation.tooltip}"
                        showMoreLabel="${wiredfurni.params.variables.operation.advanced}"
                        width={OPERATOR_WIDTH}
                    />
                    <WiredValueOrVariableSection
                        title={null}
                        mergedId={CINEMATIC_SPEECH_OPERAND_SOURCE}
                        sourceTypeOptions={getMergedSourceOptions(showCinematicSpeechAction, form, CINEMATIC_SPEECH_OPERAND_SOURCE, ctx)}
                        min={WIRED_INT_MIN}
                        max={WIRED_INT_MAX}
                        state={form.operand}
                        onChange={operand => setForm({ operand })}
                        onSourceTypeSelect={sourceType => setWiredMergedSourceType(CINEMATIC_SPEECH_OPERAND_SOURCE, sourceType)}
                        variables={variables}
                        roomId={ctx.roomId}
                        disabled={!changeVariableOperatorRequiresOperand(form.operator)}
                    />
                </WiredSimpleList>
                <WiredText
                    text="${wiredfurni.params.cinematic.speech.completion.when}"
                    bold
                />
                <WiredCheckboxGroup
                    options={CINEMATIC_SPEECH_COMPLETIONS.map((completion, bit) => ({ label: `\${wiredfurni.params.cinematic.speech.completion.${completion}}`, selected: isCheckboxMaskBitSet(form.completions, bit) }))}
                    onToggle={(bit, selected) => setForm(current => ({ ...current, completions: setCheckboxMaskBit(current.completions, bit, selected) }))}
                />
            </WiredSimpleList>
        </WiredSection>
    );
};

export const ShowCinematicSpeechView: WiredElementView<ShowCinematicSpeechActionForm> = (props) => {
    const { form, setForm } = props;

    return (
        <>
            <WiredUsageInfoSection
                text="${wiredfurni.params.cinematic.speech.usage}"
                collapsed
            />
            <WiredSection title="${wiredfurni.params.message}">
                <WiredMessageEditor
                    value={form.message}
                    onChange={message => setForm({ message })}
                    height={MESSAGE_HEIGHT}
                    maxLines={MESSAGE_MAX_LINES}
                    maxCharacters={CINEMATIC_SPEECH_MAX_LENGTH}
                    placeholderNames={form.placeholderNames}
                    preview={{ styleId: CINEMATIC_SPEECH_PREVIEW_STYLE, bubbleWidth: 0, chatType: RoomChatTypeEnum.Speak }}
                />
            </WiredSection>
            <WiredSection title="${wiredfurni.params.cinematic.speech.lifetime}">
                <WiredSimpleList>
                    <WiredCheckboxOption
                        label="${wiredfurni.params.cinematic.speech.show_next}"
                        selected={form.nextEnabled}
                        onToggle={nextEnabled => setForm({ nextEnabled })}
                        last={false}
                        extra={(
                            <WiredNumberInput
                                value={form.nextDelay}
                                onChange={nextDelay => setForm({ nextDelay })}
                                width={DELAY_WIDTH}
                                {...CINEMATIC_SPEECH_NEXT_DELAY}
                            />
                        )}
                    />
                    <WiredCheckboxOption
                        label="${wiredfurni.params.cinematic.speech.timeout}"
                        selected={form.timeoutEnabled}
                        onToggle={timeoutEnabled => setForm({ timeoutEnabled })}
                        last={false}
                        extra={(
                            <WiredNumberInput
                                value={form.timeout}
                                onChange={timeout => setForm({ timeout })}
                                width={DELAY_WIDTH}
                                {...CINEMATIC_SPEECH_TIMEOUT}
                            />
                        )}
                    />
                </WiredSimpleList>
            </WiredSection>
            <WiredSection title="${wiredfurni.params.cinematic.speech.visual_settings}">
                <WiredSimpleList>
                    <WiredCheckboxOption
                        label="${wiredfurni.params.cinematic.speech.reveal}"
                        selected={form.reveal}
                        onToggle={reveal => setForm({ reveal })}
                        last={false}
                    />
                    <WiredText text="${wiredfurni.params.cinematic.speech.speaker_side}" />
                    <WiredDropdown
                        options={SIDE_OPTIONS}
                        selected={form.side}
                        onSelect={side => setForm({ side })}
                        caption="${wiredfurni.params.cinematic.speech.speaker_side}"
                    />
                </WiredSimpleList>
            </WiredSection>
            <CompletionSection {...props} />
        </>
    );
};
