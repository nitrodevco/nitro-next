/**
 * A drop-down with sub menus (`PresetManager`). It fills, and only the coloured themes dress it.
 *
 * Its labels are captions, as `WiredDropdown`'s are. A value no option has shows as it is, and no
 * value shows as "select an input", the text of the one box where that can happen.
 */
import { Box, HierarchicalDropdown } from '#base/theme';
import { HierarchicalOption } from '#base/utils';

import { useWiredCaption } from './useWiredCaption';
import { useWiredDisabled } from './useWiredDisabled';
import { useWiredFillLayout } from './useWiredFillLayout';
import { useWiredStyle } from './WiredStyleContext';

const NO_VALUE_CAPTION = '${wired.ui.input.select}';

export interface WiredHierarchicalDropdownProps {
    /** Each label a literal or `${key}`. */
    options: readonly HierarchicalOption[];
    value: string;
    onSelect: (value: string) => void;
    disabled?: boolean;
}

export const WiredHierarchicalDropdown = ({ options, value, onSelect, disabled = false }: WiredHierarchicalDropdownProps) => {
    const resolve = useWiredCaption();
    const { hierarchicalDropdown } = useWiredStyle();
    const isDisabled = useWiredDisabled(disabled);
    const fillLayout = useWiredFillLayout();

    const resolveOptions = (entries: readonly HierarchicalOption[]): HierarchicalOption[] => entries.map(entry => (entry.children
        ? { label: resolve(entry.label), children: resolveOptions(entry.children) }
        : { label: resolve(entry.label), value: entry.value }));

    return (
        <Box layout={{ flexShrink: 0, ...fillLayout }}>
            <HierarchicalDropdown
                options={resolveOptions(options)}
                value={value}
                onSelect={onSelect}
                caption={value || resolve(NO_VALUE_CAPTION)}
                disabled={isDisabled}
                colors={hierarchicalDropdown}
            />
        </Box>
    );
};
