/**
 * The settings list the purse's settings button drops down (`SettingsExtension`, template
 * `settings`). Picking an entry opens its window and folds the list away. Discord opens no window of
 * its own: it raises the `discord/settings/open` link event.
 */
import { Box, TemplateItem, TemplateWindow, useTemplate } from '#base/theme';

const PADDING = 7;
const SPACING = 3;
/** `setting_category`'s height. */
const ROW_HEIGHT = 17;
/** The gap under every extension in the column. */
const GRID_SPACING = 2;

export interface ToolbarSettingsEntry {
    key: string;
    /** Already localized. */
    label: string;
    onSelect: () => void;
}

export const ToolbarSettingsView = ({ entries }: { entries: ToolbarSettingsEntry[] }) => {
    const category = useTemplate('habbo-toolbar-com/setting_category_xml');

    if (!category) return null;

    const height = (PADDING * 2) + (entries.length * ROW_HEIGHT) + (Math.max(0, entries.length - 1) * SPACING);
    const rows: TemplateItem[] = entries.map((entry, index) => ({
        key: entry.key,
        from: category,
        bindings: {
            '': { onPointerTap: entry.onSelect },
            button_label: { caption: entry.label },
        },
        arrange: ({ root }) => {
            root()?.setX(PADDING);
            root()?.setY(PADDING + (index * (ROW_HEIGHT + SPACING)));
        },
    }));

    return (
        <Box layout={{ position: 'relative', flexShrink: 0, marginBottom: GRID_SPACING }}>
            <TemplateWindow
                id="habbo-toolbar-com/settings_xml"
                height={height}
                bindings={{ '': { added: rows } }}
            />
        </Box>
    );
};
