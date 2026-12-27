/**
 * The reserved names face of the paid name change window, turned to by `manage_reserved` and
 * `show_reserved`: a row per reserved name (the name and its `free_name`), `reserved_count`, and the
 * help or `reserved_empty` by whether there are names.
 */
import type { IReservedName } from '@nitrodevco/nitro-packets';

import { PaidNameChangeLocalizer } from '#base/commands';
import { getLayoutListItems, LayoutWindow, TemplateBindings, TemplateItem, TemplateWindows } from '#base/theme';

/** The height of `reservation_row`, which every row is cloned from. */
const ROW_HEIGHT = 38;

/** The list shows at least one row and at most four before it scrolls. */
const MIN_ROWS = 1;
const MAX_ROWS = 4;

/** The background's colour with no rows on it, else the layout's. */
const EMPTY_COLOR = 0xFFF5F5EE;
const LIST_COLOR = 0xFFD2D2C8;

/** A scrollable list's `_ITEMLIST`, narrowed while its scrollbar shows. */
const innerList = (list: LayoutWindow): LayoutWindow | undefined => (('list' in list) ? list.list as LayoutWindow | undefined : undefined);

/**
 * A `reservation_row` per reserved name; its `free_name` releases it by its id while nothing is
 * under way.
 */
export const paidNameChangeReservationItems = (reservedNames: readonly IReservedName[], releaseCaption: string, releaseEnabled: boolean, onRelease: (reservedNameId: number) => void): TemplateItem[] => reservedNames.map(reservedName => ({
    key: String(reservedName.id),
    from: 'reservation_row',
    bindings: {
        previous_name: { caption: reservedName.name },
        free_name: { caption: releaseCaption, disabled: !releaseEnabled, onPointerTap: () => onRelease(reservedName.id) },
    },
}));

/**
 * `reserved_count` is "n / limit" with a limit, else empty. `reserved_help` shows while there are
 * names, `reserved_empty` while there are none.
 */
export const paidNameChangeReservationBindings = (count: number, limit: number, localize: PaidNameChangeLocalizer): TemplateBindings => ({
    reserved_names_label: { caption: localize('avatareditor.name.reserved_names', 'Reserved names') },
    reserved_count: { caption: (limit > 0) ? `${count} / ${limit}` : '' },
    reserved_help: { visible: count > 0, caption: localize('avatareditor.name.release_help', 'Releasing a name lets another Habbo use it.') },
    names_background: { color: (count === 0) ? EMPTY_COLOR : LIST_COLOR },
    reserved_empty: { visible: count === 0, caption: localize('profile.namechange.nopreviousnames', 'You have no reserved names.') },
});

/** Lays the face out for one to four rows and returns its height, which the window is 50 taller than. */
export const arrangePaidNameChangeReservations = ({ find }: TemplateWindows, count: number): number | undefined => {
    const face = find('reservations');
    const list = find('reserved_names');
    const help = find('reserved_help');
    const background = find('names_background');
    const empty = find('reserved_empty');
    const back = find('back_reservations');

    if (!face || !list || !help || !background || !empty || !back) return undefined;

    const rows = Math.max(MIN_ROWS, Math.min(MAX_ROWS, count));
    const visible = innerList(list) ?? list;

    background.setY(((count > 0) ? (help.y + help.height) : help.y) + 8);
    list.setY(background.y + 1);
    list.setHeight((rows * ROW_HEIGHT) + ((rows - 1) * visible.getSpacing()));
    background.setHeight(list.height + 2);
    empty.setY(list.y + Math.floor((list.height - empty.height) / 2));
    back.setY(background.y + background.height + 12);
    face.setHeight(back.y + back.height + 5);

    for (const row of getLayoutListItems(visible)) row.setWidth(visible.width);

    visible.arrangeListItems();

    const reservedCount = find('reserved_count');

    reservedCount?.setX(face.width - reservedCount.width);

    return face.height;
};
