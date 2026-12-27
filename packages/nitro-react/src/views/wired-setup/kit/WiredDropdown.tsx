/**
 * The wired dialog's dropdown (`DropdownPreset`): the style's `dropdown_view` and its list, on the
 * theme's `Dropmenu`.
 *
 * Options flagged `advanced` are folded behind a last "show more" entry. Picking it lists everything
 * and keeps the list open; they fold away when the list closes, unless the selected option is
 * advanced (see `listedDropdownOptions`).
 */
import { useState } from 'react';

import { Box, Dropmenu, DropmenuOption } from '#base/theme';
import { listedDropdownOptions, showsDropdownShowMore, WiredDropdownOption } from '#base/wired';

import { useWiredCaption } from './useWiredCaption';
import { useWiredDisabled } from './useWiredDisabled';
import { useWiredFillLayout } from './useWiredFillLayout';
import { useWiredStyle } from './WiredStyleContext';

/** The height of one list row. */
const ITEM_HEIGHT = 19;
/** The "show more" entry's key, clear of every option id. */
const SHOW_MORE_KEY = 'show-more';

export interface WiredDropdownProps {
    options: readonly WiredDropdownOption[];
    /** `WIRED_DROPDOWN_NO_SELECTION` (-1) for none. */
    selected: number;
    /** Called with the picked option's id, when it differs from `selected`. */
    onSelect: (id: number) => void;
    /** Shown while nothing is selected; a literal or `${key}`. */
    caption?: string;
    /** The "show more" entry; a literal or `${key}`. */
    showMoreLabel?: string;
    /** A static width. Default -1: fills. */
    width?: number;
    disabled?: boolean;
    /** Shows the closed menu; `false` keeps it hidden and opens only its list. Default `true`. */
    visible?: boolean;
    /** A new value opens the list. */
    openRequest?: number;
}

export const WiredDropdown = ({ options, selected, onSelect, caption = '', showMoreLabel = '', width = -1, disabled = false, visible = true, openRequest }: WiredDropdownProps) => {
    const style = useWiredStyle();
    const template = style.templates.dropdown;
    const resolve = useWiredCaption();
    const isDisabled = useWiredDisabled(disabled);
    const fillLayout = useWiredFillLayout((width >= 0) ? width : undefined);
    // The advanced options are listed.
    const [ expanded, setExpanded ] = useState(false);

    // An option may have the id -1 itself ("not configured"), and is then the selected one.
    const selectedOption = options.find(option => option.id === selected);
    const listed = listedDropdownOptions(options, selected, expanded);

    const menuOptions: DropmenuOption[] = listed.map(option => ({
        key: option.id,
        label: resolve(option.label),
        selected: option.id === selected,
        disabled: option.disabled,
        onSelect: () => {
            if (option.id !== selected) onSelect(option.id);
        },
    }));

    if (showsDropdownShowMore(options, selected, expanded)) {
        menuOptions.push({ key: SHOW_MORE_KEY, label: resolve(showMoreLabel), keepOpen: true, onSelect: () => setExpanded(true) });
    }

    return (
        // `Dropmenu` draws a disabled menu at half blend itself, as `useWiredDisabled` sections
        // expect.
        <Box layout={{ flexDirection: 'row', height: template.height, flexShrink: 0, ...fillLayout }}>
            <Dropmenu
                variant={template.variant}
                caption={resolve(selectedOption ? selectedOption.label : caption)}
                options={menuOptions}
                disabled={isDisabled}
                itemHeight={ITEM_HEIGHT}
                onOpenChange={open => !open && setExpanded(false)}
                visible={visible}
                openRequest={openRequest}
                layout={{ flexGrow: 1, height: template.height }}
            />
        </Box>
    );
};
