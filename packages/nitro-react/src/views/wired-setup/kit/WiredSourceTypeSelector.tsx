/**
 * The source type picker a section carries in its header or an element places itself
 * (`SourceTypeSelectorPreset`). The style picks the face: illumina's segmented
 * `WiredNewSourceTypePicker`, or the flat `WiredSourceTypePicker` strip of the volters and ubuntu.
 *
 * The flat template sits at `y = -2` in its style, which a header list keeps: the strip reaches two
 * pixels above the row it is in.
 *
 * Controlled: a `selected` that is not among `options` shows the first option. Flash also writes
 * that back; here an element's `createForm` does that write itself.
 */
import { Box } from '#base/theme';

import { WiredNewSourceTypePicker } from './WiredNewSourceTypePicker';
import { WiredSourceTypePicker } from './WiredSourceTypePicker';
import { useWiredStyle } from './WiredStyleContext';

/** The flat template's own `y` in the volter and ubuntu styles. */
const FLAT_TEMPLATE_Y = -2;

export interface WiredSourceTypeSelectorProps {
    /** `WIRED_SOURCE_*` and `VariableExtraSourceTypes` values, in order. */
    options: readonly number[];
    selected: number;
    /** Only called for a type other than the selected one. */
    onSelect: (sourceType: number) => void;
    disabled?: boolean;
}

export const WiredSourceTypeSelector = ({ options, selected, onSelect, disabled = false }: WiredSourceTypeSelectorProps) => {
    const style = useWiredStyle();

    if (style.templates.sourceTypeSelector.kind === 'segmented') {
        return (
            <WiredNewSourceTypePicker
                options={options}
                selected={selected}
                onSelect={onSelect}
                disabled={disabled}
            />
        );
    }

    return (
        <Box layout={{ flexShrink: 0, marginTop: FLAT_TEMPLATE_Y }}>
            <WiredSourceTypePicker
                options={options}
                selected={selected}
                onSelect={onSelect}
                disabled={disabled}
            />
        </Box>
    );
};
