/**
 * A section around one variable picker (`ChooseVariableSection`), with a source type selector in its
 * header when the box passes source type options. `onChange` is the picker's selection callback,
 * through which some boxes derive other fields.
 *
 * - A merged section passes `onSourceTypeSelect` (`setWiredMergedSourceType`), and the definition's
 *   `setMergedType` retargets the picker (`setPickerTarget`).
 * - Without it the section retargets the picker itself.
 * - Either way the retargeted picker selects what that target had before and reports it through the
 *   callback, so a box that derives fields does the same in its `setMergedType`.
 * - `readVariableIds` returns `finalizePickerSelection(ctx.roomVariables, state)`.
 */
import { IWiredVariable } from '@nitrodevco/nitro-packets';

import { getPickerSelectedVariable, setPickerTarget, WiredVariableFilter, WiredVariablePickerState } from '#base/wired';

import { WiredSection } from './WiredSection';
import { WiredVariablePicker } from './WiredVariablePicker';

export interface WiredChooseVariableSectionProps {
    /** A literal or `${key}`. Default `${wiredfurni.params.variables.variable_selection}`. */
    title?: string;
    /** The header selector's source types; with none there is no selector. */
    sourceTypeOptions?: readonly number[] | null;
    /** A merged section's source type change; see above. */
    onSourceTypeSelect?: (sourceType: number) => void;
    filter?: WiredVariableFilter;
    state: WiredVariablePickerState;
    onChange: (state: WiredVariablePickerState, variable: IWiredVariable | null) => void;
    /** The room's variables (`getWiredRoomVariables`). */
    variables: readonly IWiredVariable[] | null | undefined;
    roomId: number;
    /** Greys out the whole section. */
    disabled?: boolean;
}

export const WiredChooseVariableSection = ({ title = '${wiredfurni.params.variables.variable_selection}', sourceTypeOptions, onSourceTypeSelect, filter, state, onChange, variables, roomId, disabled }: WiredChooseVariableSectionProps) => {
    const selectSourceType = onSourceTypeSelect ?? ((sourceType: number) => {
        const next = setPickerTarget(state, sourceType);

        onChange(next, getPickerSelectedVariable(variables, next));
    });

    return (
        <WiredSection
            title={title}
            disabled={disabled}
            sourceTypeSelector={sourceTypeOptions ? { options: sourceTypeOptions, selected: state.target, onSelect: selectSourceType } : undefined}
        >
            <WiredVariablePicker
                variables={variables}
                state={state}
                onChange={onChange}
                filter={filter}
                roomId={roomId}
            />
        </WiredSection>
    );
};
