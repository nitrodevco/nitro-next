/**
 * The inventory's By Room page (`inventory_xml`'s `furni_by_room`), shown only with
 * `enable_furni_by_room_fetching`.
 *
 * The filters start over when the inventory opens again; Habbo's client keeps them for the session.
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

/** Row colours (0xAARRGGBB): even, odd, and under the pointer. */
const ROW_COLOR_EVEN = 0xFFFCFBF7;
const ROW_COLOR_ODD = 0xFFEEEDE6;
const ROW_COLOR_HOVER = 0xFFE0EBEF;

const page = (name?: string) => inventoryPagePath('furni_by_room', name);

/** The scrolling part of the list, narrower while its scrollbar shows. */
const innerList = (list: LayoutWindow | undefined): (LayoutWindow & { container?: LayoutWindow }) | undefined => {
    if (!list || !('list' in list)) return undefined;

    return list.list as (LayoutWindow & { container?: LayoutWindow }) | undefined;
};

/** The header and every row are as wide as the list's scrolling part. */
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
    const userName = useUserStore(x => x.name);
    const thumbnailUrlBase = useConfigValue<string>('navigator.thumbnail.url_base') ?? '';
    const { selectFurniByRoomRoom } = useInventoryFurniByRoomActions();
    const [ ownership, setOwnership ] = useState<FurniByRoomOwnership>('all');
    const [ searchText, setSearchText ] = useState('');
    const [ hoveredRoomId, setHoveredRoomId ] = useState(-1);

    // Nothing while the list failed or has not come. The room selected before stays, else the first.
    const shownRooms = (failed || !rooms) ? [] : filterFurniByRoomRooms(rooms, ownership, furniByRoomSearchTerm(searchText), userName);
    const shownRoom = shownRooms.find(room => room.roomId === selectedRoomId) ?? shownRooms[0];
    const shownRoomId = shownRoom?.roomId ?? -1;

    useEffect(() => {
        if (active) requestFurniByRoom(send);
    }, [ active, send ]);

    useEffect(() => {
        if (active && (shownRoomId !== selectedRoomId)) selectFurniByRoomRoom(shownRoomId);
    }, [ active, shownRoomId, selectedRoomId, selectFurniByRoomRoom ]);

    // For each room selected, and again for each new list.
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
    // Only for a room whose details named its owner.
    const ownerId = shownDetails?.ownerId ?? 0;
    const hasOwnerLink = ownerId > 0;

    const clearSearch = () => setSearchText('');

    return {
        bindings: {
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

            [page('room_header')]: { caption: t('inventory.furnibyroom.roomname', 'Room name') },
            [page('items_header')]: { caption: t('inventory.furnibyroom.items', 'Items') },
            [page('room_table')]: { visible: listVisible },
            [page('room_list')]: { visible: listVisible, items: rows },
            [page('room_details')]: { visible: listVisible },
            [page('room_list_status')]: { visible: !listVisible, caption: t(statusKey, statusText) },

            [page('room_thumbnail')]: { asset: (shownRoom && thumbnailUrlBase) ? `${thumbnailUrlBase}${shownRoom.roomId}.png` : '' },
            [page('selected_room_name')]: { caption: shownRoom?.roomName ?? '' },
            [page('room_description')]: { caption: shownDetails?.description ?? '' },
            [page('room_owner')]: { caption: shownRoom?.ownerName ?? '', underline: hasOwnerLink },
            // The link takes the pointer, and shows its tooltip, only for a known owner.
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
