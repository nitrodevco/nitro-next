/**
 * The weekday and month grids of the "date matches" condition: one checkbox per label, the ticked
 * ones kept as a bit mask (bit `i` for label `i`), which is the int param the box stores.
 */
import { isCheckboxMaskBitSet, setCheckboxMaskBit } from '#base/wired';

import { WiredCheckboxGroup } from './WiredCheckboxGroup';

export interface WiredChronoMaskFilterProps {
    /** One caption per bit, a literal or `${key}`. */
    labels: readonly string[];
    mask: number;
    onChange: (mask: number) => void;
    /** Default 1. */
    columns?: number;
}

export const WiredChronoMaskFilter = ({ labels, mask, onChange, columns = 1 }: WiredChronoMaskFilterProps) => (
    <WiredCheckboxGroup
        columns={columns}
        options={labels.map((label, index) => ({ id: index, label, selected: isCheckboxMaskBitSet(mask, index) }))}
        onToggle={(id, selected) => onChange(setCheckboxMaskBit(mask, id, selected))}
    />
);
