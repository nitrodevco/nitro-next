import { IRoomObject, RoomGeometryScaleType, RoomObjectCategoryEnum, Vector3d } from '@nitrodevco/nitro-api';
import { Texture } from 'pixi.js';

import { useRoom } from '#base/context/room';
import { getFurnitureImageKey } from '#base/utils';

import { useRoomObjectModelVersion } from '../useRoomObjectModelVersion';
import { FurnitureImageSize, pickFurnitureImage } from './pickFurnitureImage';
import { useRoomEngineTexture } from './useRoomEngineTexture';

/** The furni's picture as of `_version` (`useRoomObjectModelVersion`). */
const readImageKey = (roomObject: IRoomObject, _version: string) => getFurnitureImageKey(roomObject);

/**
 * A furni in the room as `RoomEngine.getRoomObjectImage(room, id, category, Vector3d(180), 64)`
 * draws it: the object itself, with its colour, extras and stuff data - a recolorable in its colour
 * and state, a guild furni in its guild's colours, a present in its wrapping.
 * `useFurnitureImageTexture` draws a furni type, which has none of those. With `maxSize`, a furni
 * whose picture is larger is drawn as its icon (`pickFurnitureImage`).
 *
 * Not Flash's: Flash draws it once, when the furni is picked; here it is drawn again when what it is
 * drawn from changes, so a recolor shows while the infostand is open.
 */
export const useRoomFurnitureImageTexture = (objectId: number, category: RoomObjectCategoryEnum, maxSize?: FurnitureImageSize): Texture | undefined => {
    const room = useRoom();
    const modelVersion = useRoomObjectModelVersion(objectId, category);
    const roomObject = room?.getRoomObject(objectId, category);
    const key = roomObject ? `${readImageKey(roomObject, modelVersion)}|${maxSize?.width}|${maxSize?.height}` : undefined;

    return useRoomEngineTexture(key, async (listener) => {
        if (!room) return undefined;

        const draw = (scale: RoomGeometryScaleType, drawListener?: typeof listener) => room.getRoomObjectTexture(objectId, category, new Vector3d(180), scale, drawListener);

        return maxSize ? pickFurnitureImage(draw, maxSize, listener) : draw(RoomGeometryScaleType.ZoomedIn, listener);
    });
};
