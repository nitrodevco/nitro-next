import { RoomObjectCategoryEnum, RoomObjectOperationType, Vector3d } from '@nitrodevco/nitro-api';
import { SelectedRoomObjectData } from '@nitrodevco/nitro-renderer';

import { roomStore, useRoom, useRoomMouseActions, useRoomSelectedObjectActions } from '#base/context/room';
import { getValidRoomObjectDirection } from '#base/utils';

import { useRoomObjectValidation } from './useRoomObjectValidation';

/**
 * Turns the floor item being placed or moved to its next (or previous) allowed direction, if it fits
 * its tiles facing that way (`rotateActiveObjectPreview`, the wheel over the room). The last mouse
 * move is then handled again, so the ghost is where the next move would put it. Returns whether it
 * turned.
 */
export const useRotateActiveObjectPreview = () => {
    const room = useRoom();
    const { isValidLocation } = useRoomObjectValidation();
    const { setSelectedObject } = useRoomSelectedObjectActions();
    const { getMoveMouseEventCache } = useRoomMouseActions();

    const rotateActiveObjectPreview = (forward: boolean) => {
        // The selection now, not at the last render: the wheel can come between a move and its render.
        const { selectedObject } = roomStore.getState();

        if (!room || !selectedObject || (selectedObject.category !== RoomObjectCategoryEnum.Floor)) return false;

        if ((selectedObject.operation !== RoomObjectOperationType.OBJECT_MOVE) && (selectedObject.operation !== RoomObjectOperationType.OBJECT_PLACE)) return false;

        const roomObject = room.getRoomObject(selectedObject.objectId, selectedObject.category);

        if (!roomObject) return false;

        const direction = getValidRoomObjectDirection(roomObject, forward);

        if (direction === roomObject.getDirection().x) return false;

        const goal = new Vector3d(direction);

        if (!isValidLocation(roomObject, goal)) return false;

        roomObject.setDirection(goal);

        setSelectedObject(new SelectedRoomObjectData(
            selectedObject.objectId,
            selectedObject.category,
            selectedObject.operation,
            roomObject.getLocation(),
            goal,
            selectedObject.typeId,
            selectedObject.instanceData,
            selectedObject.stuffData,
            selectedObject.state,
            selectedObject.animFrame,
            selectedObject.posture,
        ));

        const moveEvent = getMoveMouseEventCache();

        if (moveEvent) room.eventHandler.handleRoomObjectEvent(moveEvent);

        return true;
    };

    return { rotateActiveObjectPreview };
};
