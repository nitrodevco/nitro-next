/**
 * One row of the advanced range section: the override checkbox, over a variable picker and a source
 * type selector (the box's source type or global), disabled while unticked.
 */
import type { IWiredVariable } from '@nitrodevco/nitro-packets';

import { setPickerTarget, variableFxOverrideFilter, VariableFxOverrideRow, variableFxOverrideSourceTypes } from '#base/wired';

import { WiredCheckboxGroup } from '../../../../kit/WiredCheckboxGroup';
import { WiredSimpleList } from '../../../../kit/WiredSimpleList';
import { WiredSourceTypeSelector } from '../../../../kit/WiredSourceTypeSelector';
import { WiredVariablePicker } from '../../../../kit/WiredVariablePicker';

export interface VariableFxVariableOverrideRowProps {
    label: string;
    row: VariableFxOverrideRow;
    /** Decides the selector's options. */
    sourceType: number;
    variables: readonly IWiredVariable[] | undefined;
    roomId: number;
    onChange: (row: VariableFxOverrideRow) => void;
}

export const VariableFxVariableOverrideRow = ({ label, row, sourceType, variables, roomId, onChange }: VariableFxVariableOverrideRowProps) => (
    <WiredCheckboxGroup
        options={[ {
            label,
            selected: row.enabled,
            extraUnder: (
                <WiredSimpleList
                    vertical={false}
                    centerVertically
                >
                    <WiredVariablePicker
                        variables={variables}
                        state={row.picker}
                        onChange={picker => onChange({ ...row, picker })}
                        filter={variableFxOverrideFilter}
                        roomId={roomId}
                    />
                    <WiredSourceTypeSelector
                        options={variableFxOverrideSourceTypes(sourceType)}
                        selected={row.picker.target}
                        onSelect={target => onChange({ ...row, picker: setPickerTarget(row.picker, target) })}
                    />
                </WiredSimpleList>
            ),
        } ]}
        onToggle={(id, enabled) => onChange({ ...row, enabled })}
    />
);
