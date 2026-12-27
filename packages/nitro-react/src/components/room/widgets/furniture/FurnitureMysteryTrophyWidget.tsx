import { RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { OpenMysteryTrophyComposer } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { useWebSocketContext } from '#base/context/communication';
import { useRoom, useRoomWidget, useRoomWidgetActions } from '#base/context/room';
import { useOwnUserId } from '#base/context/user';
import { isFurnitureOwnedBy } from '#base/utils';
import { FurnitureBannerDialogView } from '#base/views/room-widgets/furniture/FurnitureBannerDialogView';

/**
 * A mystery trophy, engraved as it is opened (`mysterytrophy` layout, at most 500 characters).
 * Whatever is typed here is what the trophy will say for good; there is no second dialog, which is
 * why the box asks so plainly. Only for its owner.
 */
export const FurnitureMysteryTrophyWidget = () => {
    const request = useRoomWidget(RoomObjectWidgetRequestEvent.MYSTERYTROPHY_OPEN_DIALOG);
    const { closeRoomWidget } = useRoomWidgetActions();
    const { send } = useWebSocketContext();
    const room = useRoom();
    const ownUserId = useOwnUserId();
    const [ inscription, setInscription ] = useState<string>('');

    const onClose = () => closeRoomWidget(RoomObjectWidgetRequestEvent.MYSTERYTROPHY_OPEN_DIALOG);

    if (!request || !isFurnitureOwnedBy(room?.getRoomObject(request.objectId, request.category), ownUserId)) return null;

    return (
        <FurnitureBannerDialogView
            layout="mysterytrophy"
            input={{ value: inscription, onChange: setInscription }}
            onConfirm={() => {
                send(new OpenMysteryTrophyComposer({ objectId: request.objectId, inscription }));
                onClose();
            }}
            onCancel={onClose}
        />
    );
};
