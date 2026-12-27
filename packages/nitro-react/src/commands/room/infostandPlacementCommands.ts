/**
 * The infostand's place more button (`InfoStandWidget`): another of the furni on the stand is placed
 * from the Builders Club by its offer (`bcOfferId`). Each drop in the room places it on page -1 and
 * starts the next ghost, so the user keeps placing until they cancel. A drop off the room places
 * nothing and ends it.
 *
 * Not ported: repeated placement, which in Flash keeps a floor furni's direction from one drop to
 * the next. Each ghost starts at its default direction, as the catalogue's do.
 */
import { RoomEngineObjectPlacedEvent, RoomObjectCategoryEnum, RoomObjectPlacementSource } from '@nitrodevco/nitro-api';
import { BuildersClubPlaceRoomItemComposer, BuildersClubPlaceWallItemComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { InfostandPlaceMoreFurni, roomStore } from '#base/context/room';

import { initializeRoomObjectInsert } from '../catalog/catalogPlacementCommands';

/** The furni's ghost, as the infostand's, by its builders club offer. */
export const requestInfostandItemToMover = (furni: InfostandPlaceMoreFurni) => {
    roomStore.getState().setInfostandPlaceMoreFurni(furni);

    initializeRoomObjectInsert(RoomObjectPlacementSource.INFO_STAND, -furni.bcOfferId, furni.category, furni.classId, furni.extraParam || undefined);
};

/**
 * The infostand's ghost was put down. A floor furni on the floor or a wall furni on a wall is placed
 * from the Builders Club, and the next ghost follows.
 */
export const onInfostandObjectPlaced = (send: Send, event: RoomEngineObjectPlacedEvent) => {
    const { objectPlacementSource, infostandPlaceMoreFurni: furni } = roomStore.getState();

    if ((objectPlacementSource !== RoomObjectPlacementSource.INFO_STAND) || !furni || !event.placedInRoom) return;

    switch (event.category) {
        case RoomObjectCategoryEnum.Floor:
            if (!event.placedOnFloor) return;

            send(new BuildersClubPlaceRoomItemComposer({ pageId: -1, offerId: furni.bcOfferId, extraParam: furni.extraParam, x: event.x, y: event.y, direction: event.direction }));
            break;
        case RoomObjectCategoryEnum.Wall:
            if (!event.placedOnWall) return;

            send(new BuildersClubPlaceWallItemComposer({ pageId: -1, offerId: furni.bcOfferId, extraParam: furni.extraParam, location: event.wallLocation }));
            break;
    }

    requestInfostandItemToMover(furni);
};
