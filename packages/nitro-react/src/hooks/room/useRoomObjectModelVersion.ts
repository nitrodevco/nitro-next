/**
 * Which version of a room object's model the component last saw: it changes whenever the model does
 * (a hand item, an effect, a posture, a furni's state or owner), and when the object itself is
 * replaced or goes.
 *
 * The model tells nothing when it changes, and with the React Compiler a read made while rendering
 * stays cached on the object, so the room's frames say when to look again. Read the model in a
 * function given this version (`readX(model, version)`), so the compiler recomputes the read with
 * it.
 */
import { RoomObjectCategoryEnum, RoomRenderedEvent } from '@nitrodevco/nitro-api';

import { useRoomEventSnapshot } from './useRoomEventSnapshot';

const ROOM_RENDERED = [ RoomRenderedEvent.ROOM_RENDERED ];

export const useRoomObjectModelVersion = (objectId: number, category: RoomObjectCategoryEnum): string => useRoomEventSnapshot(ROOM_RENDERED, (room) => {
    const roomObject = room?.getRoomObject(objectId, category);

    return roomObject ? `${roomObject.instanceId}:${roomObject.model.updateCounter}` : '';
});
