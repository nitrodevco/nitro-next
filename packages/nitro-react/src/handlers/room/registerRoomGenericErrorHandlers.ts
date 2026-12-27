import { GenericErrorMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { getRoom } from '#base/context/room';
import { systemStore } from '#base/context/system';

import { on, subscribeAll } from '../packetSubscriptions';

/** The error code for being kicked out of the room by its owner. */
const KICKED_ERROR_CODE = 4008;

/**
 * Of the generic errors only a kick concerns the room session; with no room nothing is shown. The
 * navigator's errors are in `registerNavigatorHandlers`.
 */
export const registerRoomGenericErrorHandlers = ({ subscribe }: WebSocketConnection) => subscribeAll(subscribe, [
    on(GenericErrorMessage, (data) => {
        if ((data.errorCode !== KICKED_ERROR_CODE) || !getRoom()) return;

        const { showAlert, getLocalizationValue } = systemStore.getState();

        showAlert(getLocalizationValue('generic.alert.title'), getLocalizationValue('room.error.kicked'));
    }),
]);
