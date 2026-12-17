/**
 * Build 116's `UnknownWiredUIPreset_d64138` (`PresetManager.unk_180d76`) - the window manager's
 * drop-down with sub menus as a wired preset. It fills, and looks the same in every wired style.
 *
 * Its labels are captions, as `WiredDropdown`'s are. A value no option has shows as it is, and none
 * as "select an input" (`select`, whose text is that of the one box it can happen in).
 */
import { Box, HierarchicalDropdown } from '#base/theme';
import { HierarchicalOption } from '#base/utils';

import { useWiredCaption } from './useWiredCaption';
import { useWiredDisabled } from './useWiredDisabled';
import { useWiredFillLayout } from './useWiredFillLayout';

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
            />
        </Box>
    );
};
