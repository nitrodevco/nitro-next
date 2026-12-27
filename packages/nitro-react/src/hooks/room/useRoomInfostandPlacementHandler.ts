/**
 * Acts on the placements made by the infostand's place more button. Mounted with the infostand
 * widget, which stays while the stand is closed, as in Flash.
 */
import { RoomEngineObjectEvent, RoomEngineObjectPlacedEvent } from '@nitrodevco/nitro-api';

import { onInfostandObjectPlaced } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';

import { useRoomEventDispatcher } from './useRoomEventDispatcher';

export const useRoomInfostandPlacementHandler = () => {
    const { send } = useWebSocketContext();

    useRoomEventDispatcher<RoomEngineObjectPlacedEvent>(RoomEngineObjectEvent.PLACED, event => onInfostandObjectPlaced(send, event));
};
