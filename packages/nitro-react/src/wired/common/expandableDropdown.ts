/**
 * A drop-down whose advanced options stay folded behind a "show more" entry until that entry is
 * picked, or until the selected option is itself an advanced one (`ExpandableDropdown`).
 */

export interface WiredDropdownOption {
    id: number;
    /** Shown as given; the wired kit also resolves a `${key}` form. */
    label: string;
    /** Default `false`. */
    advanced?: boolean;
    /** Not in Flash: greys the entry out and makes it unpickable. */
    disabled?: boolean;
}

/** With nothing selected, the caption shows instead. */
export const WIRED_DROPDOWN_NO_SELECTION = -1;

export const hasAdvancedDropdownOptions = (options: readonly WiredDropdownOption[]): boolean =>
    options.some(option => !!option.advanced);

/**
 * The options the list holds. Advanced ones are left out unless the list has been expanded or the
 * selected option is advanced.
 */
export const listedDropdownOptions = (options: readonly WiredDropdownOption[], selectedId: number, expanded: boolean): WiredDropdownOption[] => {
    const selected = options.find(option => option.id === selectedId);

    if (expanded || selected?.advanced) return [ ...options ];

    return options.filter(option => !option.advanced);
};

/** Whether the "show more" entry is appended: advanced options exist and are folded away. */
export const showsDropdownShowMore = (options: readonly WiredDropdownOption[], selectedId: number, expanded: boolean): boolean => {
    if (!hasAdvancedDropdownOptions(options)) return false;

    return listedDropdownOptions(options, selectedId, expanded).length < options.length;
};
