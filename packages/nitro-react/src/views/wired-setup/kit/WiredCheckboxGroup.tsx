/**
 * Checkbox options, stacked, or in `columns` columns of equal width.
 *
 * An option's id is its index unless it names one. A group stored as a bit mask uses
 * `isCheckboxMaskBitSet` and `setCheckboxMaskBit` from `#base/wired`.
 */
import { ReactNode } from 'react';

import { WiredCheckboxOption } from './WiredCheckboxOption';
import { WiredOptionGrid } from './WiredOptionGrid';

export interface WiredCheckboxGroupOption {
    /** Default: the option's index. */
    id?: number;
    /** A literal or `${key}`. */
    label: string;
    selected: boolean;
    /** A wired asset's short name, shown between the box and the caption. */
    icon?: string;
    /** Continues the option's row; disabled while the box is not ticked. */
    extra?: ReactNode;
    /** Under the row, indented; disabled while the box is not ticked. */
    extraUnder?: ReactNode;
    disabled?: boolean;
}

export interface WiredCheckboxGroupProps {
    options: WiredCheckboxGroupOption[];
    /** Called with the option's id (its index unless it names one) and its new state. */
    onToggle: (id: number, selected: boolean) => void;
    /** Default 1. */
    columns?: number;
    /** Disables the whole group. */
    disabled?: boolean;
}

export const WiredCheckboxGroup = ({ options, onToggle, columns = 1, disabled = false }: WiredCheckboxGroupProps) => (
    <WiredOptionGrid
        columns={columns}
        cells={options.map((option, index) => {
            const id = option.id ?? index;

            return {
                key: id,
                render: layout => (
                    <WiredCheckboxOption
                        key={id}
                        label={option.label}
                        icon={option.icon}
                        extra={option.extra}
                        extraUnder={option.extraUnder}
                        selected={option.selected}
                        disabled={disabled || option.disabled}
                        last={index === (options.length - 1)}
                        onToggle={selected => onToggle(id, selected)}
                        layout={layout}
                    />
                ),
            };
        })}
    />
);
