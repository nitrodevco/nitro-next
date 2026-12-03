/**
 * Build 128's reserved names (`_unmatched/UnknownClass_0b1751`), the face of the paid name change
 * window that `manage_reserved` and `show_reserved` turn to: a row per reserved name - the name and
 * its `free_name` - in `reserved_names`, `reserved_count` as "n / limit", the help over the list
 * while it holds a name and `reserved_empty` in it while it holds none (`render`, `unk_94ab32`).
 */
import type { IReservedName } from '@nitrodevco/nitro-packets';

import { PaidNameChangeLocalizer } from '#base/commands';
import { getLayoutListItems, LayoutWindow, TemplateBindings, TemplateItem, TemplateWindows } from '#base/theme';

/** `obf_T1T.height`: the layout's `reservation_row`, which every row is cloned from. */
const ROW_HEIGHT = 38;

/** `render`: the list shows at least one row and at most four before it scrolls. */
const MIN_ROWS = 1;
const MAX_ROWS = 4;

/** `render`'s `names_background`: the row colour with no rows on it, else the layout's. */
const EMPTY_COLOR = 0xFFF5F5EE;
const LIST_COLOR = 0xFFD2D2C8;

/** `visibleRegion`'s list: a scrollable list's `_ITEMLIST`, narrowed while its scrollbar shows. */
const innerList = (list: LayoutWindow): LayoutWindow | undefined => (('list' in list) ? list.list as LayoutWindow | undefined : undefined);

/** `render`'s rows: each reserved name's clone of `reservation_row`, its `free_name` releasing it by its id while nothing is under way (`unk_94ab32`). */
export const paidNameChangeReservationItems = (reservedNames: readonly IReservedName[], releaseCaption: string, releaseEnabled: boolean, onRelease: (reservedNameId: number) => void): TemplateItem[] => reservedNames.map(reservedName => ({
    key: String(reservedName.id),
    from: 'reservation_row',
    bindings: {
        previous_name: { caption: reservedName.name },
        free_name: { caption: releaseCaption, disabled: !releaseEnabled, onPointerTap: () => onRelease(reservedName.id) },
    },
}));

/**
 * `render` and `unk_94ab32`'s captions and what shows: `reserved_count` as "n / limit" with a limit,
 * else empty; `reserved_help` while there are names, `reserved_empty` while there are none, and the
 * background's colour for each.
 */
export const paidNameChangeReservationBindings = (count: number, limit: number, localize: PaidNameChangeLocalizer): TemplateBindings => ({
    reserved_names_label: { caption: localize('avatareditor.name.reserved_names', 'Reserved names') },
    reserved_count: { caption: (limit > 0) ? `${count} / ${limit}` : '' },
    reserved_help: { visible: count > 0, caption: localize('avatareditor.name.release_help', 'Releasing a name lets another Habbo use it.') },
    names_background: { color: (count === 0) ? EMPTY_COLOR : LIST_COLOR },
    reserved_empty: { visible: count === 0, caption: localize('profile.namechange.nopreviousnames', 'You have no reserved names.') },
});

/**
 * `render`'s layout and `unk_94ab32`'s count: the background 8 under the help (under where it would
 * be, with no names), the list in it 1 in, tall enough for one to four rows; `reserved_empty` centred
 * down the list; `back_reservations` 12 under the background and the face 5 under that; each row as
 * wide as the list's visible part; `reserved_count` against the face's right edge. The face's height,
 * which the window is 50 taller than.
 */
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
