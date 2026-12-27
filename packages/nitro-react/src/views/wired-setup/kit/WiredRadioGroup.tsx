/**
 * Radio options of which one is selected, stacked or in `columns` columns of equal width
 * (`RadioGroupPreset`).
 *
 * Controlled: `selected` is the chosen option's id. Flash selects id 0 on construction, so a form's
 * default for a radio param is 0 unless the box says otherwise.
 */
import { ReactNode } from 'react';

import { WiredOptionGrid } from './WiredOptionGrid';
import { WiredRadioButton } from './WiredRadioButton';

export interface WiredRadioOption {
    id: number;
    /** A literal or `${key}`. */
    label: string;
    /** A wired asset's short name, shown between the button and the caption. */
    icon?: string;
    /** Continues the option's row; disabled while the option is not selected. */
    extra?: ReactNode;
    /** Under the row, indented; disabled while the option is not selected. */
    extraUnder?: ReactNode;
    /** With several columns: the option takes the rest of its row and the next one starts a new row. */
    newLine?: boolean;
    disabled?: boolean;
}

export interface WiredRadioGroupProps {
    options: WiredRadioOption[];
    selected: number;
    onSelect: (id: number) => void;
    /** The column count. Default 1. */
    columns?: number;
    /** Disables the whole group. */
    disabled?: boolean;
}

export const WiredRadioGroup = ({ options, selected, onSelect, columns = 1, disabled = false }: WiredRadioGroupProps) => (
    <WiredOptionGrid
        columns={columns}
        cells={options.map((option, index) => ({
            key: option.id,
            newLine: option.newLine,
            render: layout => (
                <WiredRadioButton
                    key={option.id}
                    label={option.label}
                    icon={option.icon}
                    extra={option.extra}
                    extraUnder={option.extraUnder}
                    selected={option.id === selected}
                    disabled={disabled || option.disabled}
                    last={index === (options.length - 1)}
                    onSelect={() => onSelect(option.id)}
                    layout={layout}
                />
            ),
        }))}
    />
);
