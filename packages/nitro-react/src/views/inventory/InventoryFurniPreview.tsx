/**
 * The furni page's preview (`furni_preview_widget`): the selected group's furni in a showcase room
 * painted like the room the user is standing in, so a chair is seen against the floor it would be
 * placed on.
 *
 * - A room paper replaces the pattern of its own plane, and a landscape adds a window wall item for
 *   it to show through.
 * - A floor item draws with the floor only, so nothing stands behind it.
 */
import { IObjectData, RoomId, Vector3d } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader } from '@nitrodevco/nitro-renderer';
import { useEffect, useState } from 'react';

import { RoomPreviewer, RoomPreviewerHandle } from '#base/components';
import { INVENTORY_FURNI_CATEGORY_FLOOR, INVENTORY_FURNI_CATEGORY_LANDSCAPE, INVENTORY_FURNI_CATEGORY_WALLPAPER, InventoryFurniGroup, InventoryFurniItem, isInventoryFurniGroupWallItem, isRoomLayoutCategory } from '#base/context/inventory';
import { getRoomPatterns } from '#base/context/room';
import { BoxLayout } from '#base/theme';

/** Wall and floor items are both placed at 90 degrees. */
const PREVIEW_DIRECTION = new Vector3d(90, 0, 0);

interface InventoryFurniPreviewProps {
    group: InventoryFurniGroup;
    /** The group's selected item, else `peek`. */
    item: InventoryFurniItem | undefined;
    layout?: BoxLayout;
}

/** What the preview should show for the selected group, worked out once per selection. */
type PreviewRequest = {
    /** The room's own patterns, which the showcase takes whatever is being previewed. */
    floorType: string;
    wallType: string;
    landscapeType: string;
} & (
    | { kind: 'room_layout'; withWindow: boolean }
    | { kind: 'wall'; typeId: number; objectData: string }
    | { kind: 'floor'; typeId: number; stuffData: IObjectData; extra: number }
);

const getPreviewRequest = (group: InventoryFurniGroup, item: InventoryFurniItem | undefined): PreviewRequest | undefined => {
    if (!item) return undefined;

    const { wallType, floorType, landscapeType } = getRoomPatterns();

    if (isRoomLayoutCategory(item.category)) {
        const pattern = group.stuffData.getLegacyString();

        // The paper being previewed replaces whichever of the three it is.
        return {
            kind: 'room_layout',
            floorType: (item.category === INVENTORY_FURNI_CATEGORY_FLOOR) ? pattern : floorType,
            wallType: (item.category === INVENTORY_FURNI_CATEGORY_WALLPAPER) ? pattern : wallType,
            landscapeType: (item.category === INVENTORY_FURNI_CATEGORY_LANDSCAPE) ? pattern : landscapeType,
            withWindow: item.category === INVENTORY_FURNI_CATEGORY_LANDSCAPE,
        };
    }

    if (isInventoryFurniGroupWallItem(group)) return { kind: 'wall', floorType, wallType, landscapeType, typeId: group.typeId, objectData: item.stuffData.getLegacyString() };

    return { kind: 'floor', floorType, wallType, landscapeType, typeId: group.typeId, stuffData: group.stuffData, extra: group.extra };
};

export const InventoryFurniPreview = ({ group, item, layout }: InventoryFurniPreviewProps) => {
    const [ previewer, setPreviewer ] = useState<RoomPreviewerHandle | null>(null);

    // The room's patterns are read when the selection changes, not during render: they live on the
    // engine's room object rather than in a store, and a group's identity only changes when the
    // group does (the furni slice copies a group when it edits it).
    useEffect(() => {
        const room = previewer?.room;
        const request = previewer ? getPreviewRequest(group, item) : undefined;

        if (!previewer || !room || !request) return;

        // The showcase is painted like the current room whatever is previewed; a paper then
        // overrides its own plane.
        room.updateRoomPlaneType(request.floorType, request.wallType, request.landscapeType);

        switch (request.kind) {
            case 'room_layout':
                room.updateRoomPlaneVisibilities(true, true);

                if (request.withWindow) {
                    // Something for the landscape to show through.
                    const typeId = GetRoomContentLoader().getFurnitureWallTypeIdForName('window_double_default');

                    if (typeId > -1) previewer.addWallItem(typeId, PREVIEW_DIRECTION, '');
                }
                break;
            case 'wall':
                room.updateRoomPlaneVisibilities(true, true);
                previewer.addWallItem(request.typeId, PREVIEW_DIRECTION, request.objectData);
                break;
            case 'floor':
                room.updateRoomPlaneVisibilities(false, true);
                previewer.addFloorItem(request.typeId, PREVIEW_DIRECTION, request.stuffData, request.extra);
                break;
        }
    }, [ previewer, group, item ]);

    return (
        <RoomPreviewer
            roomId={RoomId.TEMP_ROOM_INVENTORY}
            showWalls
            showFloor
            onReady={setPreviewer}
            layout={layout}
        />
    );
};
