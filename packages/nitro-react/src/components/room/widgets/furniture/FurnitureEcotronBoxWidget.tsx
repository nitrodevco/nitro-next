import { RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';

import { closeEcotronBox, ECOTRONBOX_OPENED_WIDGET, EcotronBoxOpenedData, openEcotronBox } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useIsRoomOwner, useRoomWidget } from '#base/context/room';
import { ClientGates, useClientGate } from '#base/context/user';
import { useRoomFurnitureData } from '#base/hooks';
import { FurnitureEcotronBoxView } from '#base/views/room-widgets/furniture/FurnitureEcotronBoxView';

/**
 * A recycler prize box's card - `EcotronBoxFurniWidget`'s `UPDATE_PACKAGEINFO`, with what
 * `FurnitureEcotronBoxWidgetHandler` reads off the box: its date (`furniture_data`), its class and
 * whether the player may open it (`controller`: `isRoomOwner || isAnyRoomController`). Open sends
 * the gift's `PresentOpen` and leaves the card up until the box leaves the room; the prize comes
 * back on `FurnitureEcotronBoxOpenedWidget`, which this card makes way for.
 */
export const FurnitureEcotronBoxWidget = () => {
    const request = useRoomWidget(RoomObjectWidgetRequestEvent.ECOTRONBOX);
    const opened = useRoomWidget<EcotronBoxOpenedData>(ECOTRONBOX_OPENED_WIDGET);
    const furnitureData = useRoomFurnitureData(request?.objectId ?? -1, request?.category ?? 0);
    const isRoomOwner = useIsRoomOwner();
    const isAnyRoomController = useClientGate(ClientGates.AnyRoomController);
    const { send } = useWebSocketContext();

    // The prize is drawn on the same card (`RWEBDUE_CONTENTS` builds it again), so this one goes.
    if (!request || opened?.data?.contents) return null;

    const furniTypeName = furnitureData?.furnitureData?.className ?? '';
    const canOpen = isRoomOwner || isAnyRoomController;

    const onOpen = () => {
        if (canOpen) openEcotronBox(send, request.objectId, furniTypeName);
    };

    return (
        <FurnitureEcotronBoxView
            furniTypeName={furniTypeName}
            date={furnitureData?.stuffData?.getLegacyString() ?? ''}
            canOpen={canOpen}
            onOpen={onOpen}
            onClose={closeEcotronBox}
        />
    );
};
