import { RoomObjectVariableEnum } from '@nitrodevco/nitro-api';
import { ConfigurationItemStatesMessage } from '@nitrodevco/nitro-packets';

import { closeFurniAreaMenu, closeUserChooser, isUserChooserDisabled } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';
import { systemStore } from '#base/context/system';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * What the room's wired configuration items switch on. As in Flash they are kept on the room. The
 * two that gate React (hand item control and free furni movements) are also mirrored into the store,
 * since a room value does not re-render anything.
 *
 * `ChooserDisabled` is read when the user chooser opens or refreshes, and turning it on closes an
 * open one for a user without rights, and the furni area menu, which lists users too.
 * `CameraDisabled` is read as the camera opens, and closes an open one.
 */
export const registerRoomConfigurationItemsHandlers = ({ subscribe }: WebSocketConnection) => {
    const { setIsHanditemControlBlocked, setIsFreeFurniMovementsMode } = roomStore.getState();

    return subscribeAll(subscribe, [
        on(ConfigurationItemStatesMessage, (data) => {
            const room = getRoom();

            if (!room) return;

            room.setRoomValue(RoomObjectVariableEnum.HanditemControlBlocked, data.isHanditemControlBlocked ? 1 : 0);
            room.setRoomValue(RoomObjectVariableEnum.ChooserDisabled, data.chooserDisabled ? 1 : 0);
            room.setRoomValue(RoomObjectVariableEnum.FreeFurniMovementsMode, data.freeFurniMovementsEnabled ? 1 : 0);
            room.setRoomValue(RoomObjectVariableEnum.CameraDisabled, data.cameraDisabled ? 1 : 0);
            room.setInvisibleFurni(data.invisibleFurni);

            if (data.cameraDisabled) systemStore.getState().hideWindow('camera');

            if (isUserChooserDisabled()) {
                closeUserChooser();
                closeFurniAreaMenu();
            }

            setIsHanditemControlBlocked(data.isHanditemControlBlocked);
            setIsFreeFurniMovementsMode(data.freeFurniMovementsEnabled);
        }),
    ]);
};
