/**
 * The inventory's By Room page - Habbo's build 116 `furni_by_room` tab and its controller
 * `UnknownClass_8f8603`, on `inventory_xml`'s `furni_by_room` window: the rooms where the user's
 * furniture stands, a room's details, and taking all of it back from one. `InventoryView` shows the
 * tab only with the configuration's `enable_furni_by_room_fetching`, as build 116 does.
 *
 * - `categorySwitch`: each time the tab is shown the list is asked for, at most once in 20 s
 *   (`requestFurniByRoom`). The page shows neither the window's loading nor its empty container
 *   (`setViewToCategory` hides both, and this controller shows neither).
 * - `unk_c032cc`: `room_ownership` - all rooms, the user's own, the others' - and `room_search`,
 *   which filters on every change by the room's or the owner's name (trimmed, case aside);
 *   `clear_room_search` and Escape empty it, and `room_search_hint` shows while it is empty.
 * - `updateView`: `room_table`, `room_list` and `room_details` while the list shows a room, else
 *   `room_list_status` says why it shows none (`furniByRoomStatusText`). A row (`room_row`, cloned)
 *   has the room's name, owner and furni count, its colour by its place in the list and another
 *   under the pointer, and `selection` while it is the room selected - the one selected before,
 *   else the first. The header and the rows are as wide as the list's scrolling part.
 * - `selectRoom` / `updateRoomPreview`: the room's name and owner, its thumbnail
 *   (`navigator.thumbnail.url_base` + `<id>.png`), and once the guest room answer has come - asked
 *   for 300 ms after the room is selected (`requestFurniByRoomDetails`) - its description and owner:
 *   `room_owner` is underlined and `room_owner_link` opens the owner's profile only for a room that
 *   shows its owner. `visit_room` follows `navigator/goto/<id>`; `pickup_furni` asks to pick up
 *   everything of the user's from the room, and is disabled while a pick-up waits for its answer
 *   (`askToPickUpFurniFromRoom`).
 *
 * The filters are the page's and start over when the inventory opens again; Flash's controller
 * keeps them for the session. The hand cursor Flash sets over a row comes with its click here.
 */
import { useEffect, useState } from 'react';

import { askToPickUpFurniFromRoom, openClientLink, openProfile, requestFurniByRoom, requestFurniByRoomDetails } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useInventoryFurniByRoomActions, useInventoryStore } from '#base/context/inventory';
import { useConfigValue, useTranslation } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { LayoutWindow, TemplateItem, TemplateWindows } from '#base/theme';
import { filterFurniByRoomRooms, FURNI_BY_ROOM_OWNERSHIPS, FurniByRoomOwnership, furniByRoomSearchTerm, furniByRoomStatusText } from '#base/utils';

import { InventoryPage, InventoryPageContext, inventoryPagePath, NO_INVENTORY_PAGE } from './inventoryPage';

/** `updateView`'s row colours (`IWindow.color`, 0xAARRGGBB): an even row, an odd one, and the row under the pointer. */
const ROW_COLOR_EVEN = 0xFFFCFBF7;
const ROW_COLOR_ODD = 0xFFEEEDE6;
const ROW_COLOR_HOVER = 0xFFE0EBEF;

const page = (name?: string) => inventoryPagePath('furni_by_room', name);

/** `room_list.scrollableWindow`: the scrollable list's `_ITEMLIST`, narrowed while its scrollbar shows. */
const innerList = (list: LayoutWindow | undefined): (LayoutWindow & { container?: LayoutWindow }) | undefined => {
    if (!list || !('list' in list)) return undefined;

    return list.list as (LayoutWindow & { container?: LayoutWindow }) | undefined;
};

/**
 * `getWindowContainer` (and its `WE_RESIZED` listener) and `updateView`: `room_list_header` and
 * every row as wide as the list's scrolling part.
 */
const arrange = ({ find }: TemplateWindows) => {
    const inner = innerList(find(page('room_list')));

    if (!inner) return;

    find(page('room_list_header'))?.setWidth(inner.width);

    for (const row of inner.container?.children ?? []) row.setWidth(inner.width);
};

export const useInventoryFurniByRoomPage = ({ active }: InventoryPageContext): InventoryPage => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const rooms = useInventoryStore(x => x.furniByRoomRooms);
    const failed = useInventoryStore(x => x.furniByRoomFailed);
    const details = useInventoryStore(x => x.furniByRoomDetails);
    const selectedRoomId = useInventoryStore(x => x.furniByRoomSelectedRoomId);
    const pickupRoomId = useInventoryStore(x => x.furniByRoomPickupRoomId);
    // `sessionData.userName`: whose rooms are "your rooms".
    const userName = useUserStore(x => x.name);
    const thumbnailUrlBase = useConfigValue<string>('navigator.thumbnail.url_base') ?? '';
    const { selectFurniByRoomRoom } = useInventoryFurniByRoomActions();
    // `unk_ff49f4`, `room_search`'s text, and the row under the pointer.
    const [ ownership, setOwnership ] = useState<FurniByRoomOwnership>('all');
    const [ searchText, setSearchText ] = useState('');
    const [ hoveredRoomId, setHoveredRoomId ] = useState(-1);

    // `unk_bb70f0`: nothing while the list is failed or has not come; then `updateView`'s
    // selection - the room selected before, else the first.
    const shownRooms = (failed || !rooms) ? [] : filterFurniByRoomRooms(rooms, ownership, furniByRoomSearchTerm(searchText), userName);
    const shownRoom = shownRooms.find(room => room.roomId === selectedRoomId) ?? shownRooms[0];
    const shownRoomId = shownRoom?.roomId ?? -1;

    useEffect(() => {
        if (active) requestFurniByRoom(send);
    }, [ active, send ]);

    useEffect(() => {
        if (active && (shownRoomId !== selectedRoomId)) selectFurniByRoomRoom(shownRoomId);
    }, [ active, shownRoomId, selectedRoomId, selectFurniByRoomRoom ]);

    // `selectRoom` -> `unk_e454a7`, for each room selected and each time a list draws it again.
    useEffect(() => {
        if (active && (shownRoomId !== -1)) requestFurniByRoomDetails(send, shownRoomId);
    }, [ active, shownRoomId, rooms, send ]);

    if (!active) return NO_INVENTORY_PAGE;

    const listVisible = shownRooms.length > 0;
    const [ statusKey, statusText ] = furniByRoomStatusText(failed, rooms);

    const rows: TemplateItem[] = shownRooms.map((room, index) => ({
        key: String(room.roomId),
        from: page('room_row'),
        bindings: {
            '': {
                color: (room.roomId === hoveredRoomId) ? ROW_COLOR_HOVER : (((index % 2) === 0) ? ROW_COLOR_EVEN : ROW_COLOR_ODD),
                onPointerOver: () => setHoveredRoomId(room.roomId),
                onPointerOut: () => setHoveredRoomId(current => ((current === room.roomId) ? -1 : current)),
                onPointerTap: () => selectFurniByRoomRoom(room.roomId),
            },
            selection: { visible: room.roomId === shownRoomId },
            room_name: { caption: room.roomName },
            row_owner: { caption: room.ownerName },
            furni_count: { caption: String(room.furniCount) },
        },
    }));

    const shownDetails = shownRoom ? details[shownRoom.roomId] : undefined;
    // `updateRoomPreview`: the owner link only for a room whose details named its owner.
    const ownerId = shownDetails?.ownerId ?? 0;
    const hasOwnerLink = ownerId > 0;

    const clearSearch = () => setSearchText('');

    return {
        bindings: {
            // `unk_c032cc`.
            [page('room_ownership')]: {
                options: FURNI_BY_ROOM_OWNERSHIPS.map(([ , key, text ]) => t(key, text)),
                selection: Math.max(0, FURNI_BY_ROOM_OWNERSHIPS.findIndex(([ id ]) => id === ownership)),
                onSelect: index => setOwnership(FURNI_BY_ROOM_OWNERSHIPS[index]?.[0] ?? 'all'),
            },
            [page('room_search')]: {
                caption: searchText,
                tooltip: t('generic.search', 'Search'),
                onChange: setSearchText,
                onKeyDown: (key) => {
                    if (key === 'Escape') clearSearch();
                },
            },
            [page('clear_room_search')]: { visible: searchText.length > 0, onPointerTap: clearSearch },
            [page('room_search_hint')]: { visible: searchText.length === 0, caption: t('navigator.filter.input.placeholder', 'Filter rooms by…') },

            // `getWindowContainer`'s captions, then `updateView`.
            [page('room_header')]: { caption: t('inventory.furnibyroom.roomname', 'Room name') },
            [page('items_header')]: { caption: t('inventory.furnibyroom.items', 'Items') },
            [page('room_table')]: { visible: listVisible },
            [page('room_list')]: { visible: listVisible, items: rows },
            [page('room_details')]: { visible: listVisible },
            [page('room_list_status')]: { visible: !listVisible, caption: t(statusKey, statusText) },

            // `selectRoom` / `updateRoomPreview`.
            [page('room_thumbnail')]: { asset: (shownRoom && thumbnailUrlBase) ? `${thumbnailUrlBase}${shownRoom.roomId}.png` : '' },
            [page('selected_room_name')]: { caption: shownRoom?.roomName ?? '' },
            [page('room_description')]: { caption: shownDetails?.description ?? '' },
            [page('room_owner')]: { caption: shownRoom?.ownerName ?? '', underline: hasOwnerLink },
            // `setParamFlag(1, ownerId > 0)`: the link takes the pointer, and shows its tooltip, only then.
            [page('room_owner_link')]: {
                tooltip: hasOwnerLink ? t('navigator.tooltip.roominfo.owner', 'Room owner') : undefined,
                onPointerTap: hasOwnerLink ? () => openProfile(send, ownerId) : undefined,
            },
            [page('visit_room')]: {
                caption: t('inventory.furni.gotoroom', 'Go to room'),
                onPointerTap: () => shownRoom && openClientLink(send, `navigator/goto/${shownRoom.roomId}`),
            },
            [page('pickup_furni')]: {
                caption: t('inventory.furnibyroom.pickupfurnifromhere', 'Pick up furni from here'),
                disabled: pickupRoomId !== -1,
                onPointerTap: () => shownRoom && askToPickUpFurniFromRoom(send, shownRoom.roomId),
            },
        },
        arrange,
    };
};
