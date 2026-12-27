import { setWiredMergedSourceType } from '#base/commands';
import { getWiredRoomVariables, isWithVariableValueSelectionEnabled, WIRED_COMPARISON_OPERATORS, WiredElementView, WITH_VARIABLE_VALUE_MAX, WITH_VARIABLE_VALUE_MIN, withVariableReferenceSourceOptions, WithVariableSelectorForm } from '#base/wired';

import { WiredCheckboxOption } from '../../kit/WiredCheckboxOption';
import { WiredChooseVariableSection } from '../../kit/WiredChooseVariableSection';
import { WiredDisabled } from '../../kit/WiredDisabled';
import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';
import { WiredValueOrVariableSection } from '../../kit/WiredValueOrVariableSection';

/** The merged selection the reference belongs to. */
const REFERENCE_MERGED_ID = 0;

export const WithVariableView: WiredElementView<WithVariableSelectorForm> = ({ form, setForm, triggerable, ctx }) => {
    const variables = getWiredRoomVariables(triggerable);
    const sourceTypeOptions = withVariableReferenceSourceOptions(form.reference.picker.target, ctx);
    const valueSelectionEnabled = isWithVariableValueSelectionEnabled(form);

    return (
        <>
            <WiredChooseVariableSection
                state={form.picker}
                onChange={(picker, variable) => setForm({ picker, variableHasValue: !!variable && variable.hasValue })}
                variables={variables}
                roomId={ctx.roomId}
            />
            <WiredSection
                title="${wiredfurni.params.choose_type}"
                disabled={!form.variableHasValue}
            >
                <WiredCheckboxOption
                    label="${wiredfurni.params.variables.value_settings.select_by_value}"
                    selected={form.selectByValue}
                    onToggle={selectByValue => setForm({ selectByValue })}
                    disabled={!form.variableHasValue}
                />
            </WiredSection>
            <WiredSection
                title="${wiredfurni.params.comparison_selection}"
                disabled={!valueSelectionEnabled}
            >
                <WiredRadioGroup
                    options={[ ...WIRED_COMPARISON_OPERATORS ]}
                    columns={WIRED_COMPARISON_OPERATORS.length}
                    selected={form.comparison}
                    onSelect={comparison => setForm({ comparison })}
                    disabled={!valueSelectionEnabled}
                />
            </WiredSection>
            <WiredDisabled disabled={!valueSelectionEnabled}>
                <WiredValueOrVariableSection
                    title="${wiredfurni.params.variables.reference_value}"
                    mergedId={REFERENCE_MERGED_ID}
                    sourceTypeOptions={sourceTypeOptions}
                    min={WITH_VARIABLE_VALUE_MIN}
                    max={WITH_VARIABLE_VALUE_MAX}
                    state={form.reference}
                    onChange={reference => setForm({ reference })}
                    onSourceTypeSelect={sourceType => setWiredMergedSourceType(REFERENCE_MERGED_ID, sourceType)}
                    variables={variables}
                    roomId={ctx.roomId}
                    sameHolderTarget={form.picker.target}
                />
            </WiredDisabled>
        </>
    );
};
