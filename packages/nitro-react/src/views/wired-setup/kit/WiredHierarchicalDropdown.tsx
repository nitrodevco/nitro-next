/**
 * Build 116's `UnknownWiredUIPreset_d64138` (`PresetManager.unk_180d76`) - the window manager's
 * drop-down with sub menus as a wired preset. It fills, and looks the same in every wired style.
 *
 * Its labels are captions, as `WiredDropdown`'s are. Flash's caption for a value no option has
 * (`select`) is not here: its two users only ever select a listed one.
 */
import { Box, HierarchicalDropdown } from '#base/theme';
import { HierarchicalOption } from '#base/utils';

import { useWiredCaption } from './useWiredCaption';
import { useWiredDisabled } from './useWiredDisabled';
import { useWiredFillLayout } from './useWiredFillLayout';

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
                disabled={isDisabled}
            />
        </Box>
    );
};
