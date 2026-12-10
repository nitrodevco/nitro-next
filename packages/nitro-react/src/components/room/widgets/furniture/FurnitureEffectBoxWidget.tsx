import { RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { UseFurnitureComposer } from '@nitrodevco/nitro-packets';

import { useWebSocketContext } from '#base/context/communication';
import { useRoom, useRoomWidget, useRoomWidgetActions } from '#base/context/room';
import { useOwnUserId } from '#base/context/user';
import { isFurnitureOwnedBy } from '#base/utils';
import { FurnitureBannerDialogView } from '#base/views/room-widgets/furniture/FurnitureBannerDialogView';

/**
 * The effect box is opened once and gone, so it asks before spending itself. From build 136
 * (`FurnitureContextMenuWidgetHandler.onEffectBoxOpenDialogRequested`) only for its owner.
 */
export const FurnitureEffectBoxWidget = () => {
    const request = useRoomWidget(RoomObjectWidgetRequestEvent.EFFECTBOX_OPEN_DIALOG);
    const { closeRoomWidget } = useRoomWidgetActions();
    const { send } = useWebSocketContext();
    const room = useRoom();
    const ownUserId = useOwnUserId();

    const onClose = () => closeRoomWidget(RoomObjectWidgetRequestEvent.EFFECTBOX_OPEN_DIALOG);

    if (!request || !isFurnitureOwnedBy(room?.getRoomObject(request.objectId, request.category), ownUserId)) return null;

    return (
        <FurnitureBannerDialogView
            layout="effectbox"
            onConfirm={() => {
                send(new UseFurnitureComposer({ objectId: request.objectId, param: 0 }));
                onClose();
            }}
            onCancel={onClose}
        />
    );
};
