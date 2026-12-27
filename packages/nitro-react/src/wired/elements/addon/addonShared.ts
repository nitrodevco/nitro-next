/**
 * What several add-on boxes share.
 *
 * The drop-down rules below are Flash's: initialising selects the option with that id, or nothing
 * when there is none, and an empty selection's id reads as 0, not -1. A box that reads that id into
 * its params therefore sends 0 for "nothing selected", and a box that re-initialises a drop-down
 * with its own selected id asks for option 0 after an empty selection.
 */
import { WIRED_DROPDOWN_NO_SELECTION } from '../../common/expandableDropdown';
import { normalizeWiredVariableName } from '../../common/WiredVariableSections';
import { getWiredBoolean, type WiredTriggerable } from '../../WiredTriggerable';

/**
 * The name and type sections of the placeholder add-ons: the placeholder's name and whether it shows
 * every selected item joined by a delimiter. String param: the name, then `\t` and the delimiter for
 * a multiple placeholder; int param 0 is the multiple flag.
 *
 * The form holds the name with spaces as underscores and in lower case
 * (`normalizeWiredVariableName`) however it was set, which is how Flash reads its field.
 */
export interface WiredPlaceholderAddonFields {
    name: string;
    showMultiple: boolean;
    delimiter: string;
}

export const readWiredPlaceholderAddonFields = (triggerable: WiredTriggerable): WiredPlaceholderAddonFields => {
    const parts = triggerable.stringParam.split('\t');

    return {
        name: normalizeWiredVariableName(parts[0]),
        showMultiple: getWiredBoolean(triggerable, 0),
        delimiter: (parts.length > 1) ? parts[1] : '',
    };
};

export const writeWiredPlaceholderAddonString = (fields: WiredPlaceholderAddonFields): string =>
    (fields.showMultiple ? `${fields.name}\t${fields.delimiter}` : fields.name);

/** The selection the drop-down shows after being initialised with `id`. */
export const reinitWiredDropdownSelection = (optionIds: readonly number[], id: number): number =>
    (optionIds.includes(id) ? id : WIRED_DROPDOWN_NO_SELECTION);

/** What an empty selection reads as. */
export const readWiredDropdownSelectedId = (selected: number): number =>
    ((selected === WIRED_DROPDOWN_NO_SELECTION) ? 0 : selected);
