import { RoomEngineObjectEvent, RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';

import { submitTeleportRelink } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoomStore, useRoomTeleportRelinkActions } from '#base/context/room';
import { useRoomEventDispatcher } from '#base/hooks';
import { InfostandTeleportRelinkView } from '#base/views/room-widgets/object-infostand/InfostandTeleportRelinkView';

/**
 * The teleport relink dialog of Habbo's build 116 (`UnknownClass_0f9d2a`), which the furni
 * infostand's `relink` button opens (`InfoStandWidget.unk_c24306`, here `openTeleportRelink`). It
 * is the desktop's, not the infostand's corner, and outlives the infostand - only the widget's
 * `dispose` takes it down - so it is mounted with the room's widgets. The choice is sent by
 * `submitTeleportRelink`; the answer comes through the infostand's handlers.
 *
 * While it is up, a furni of its menu selected in the room is chosen in the menu
 * (`unk_4ba407` on `RoomEngineObjectEvent.SELECTED`), which enables the confirm button - not while
 * the answer is awaited, which the store's action refuses.
 */
export const RoomTeleportRelinkWidget = () => {
    const relink = useRoomStore(x => x.teleportRelink);
    const { closeTeleportRelink, selectTeleportRelinkTarget } = useRoomTeleportRelinkActions();
    const { send } = useWebSocketContext();

    useRoomEventDispatcher<RoomEngineObjectEvent>(RoomEngineObjectEvent.SELECTED, (event) => {
        if (!relink || (Number(event.category) !== Number(RoomObjectCategoryEnum.Floor))) return;

        const index = relink.targets.findIndex(target => target.id === event.objectId);

        if (index >= 0) selectTeleportRelinkTarget(index + 1);
    }, !!relink);

    if (!relink) return null;

    return (
        <InfostandTeleportRelinkView
            key={relink.sourceId}
            labels={relink.targets.map(target => target.label)}
            selection={relink.selection}
            pending={relink.pending}
            onSelect={selectTeleportRelinkTarget}
            onConfirm={() => submitTeleportRelink(send)}
            onClose={closeTeleportRelink}
        />
    );
};
