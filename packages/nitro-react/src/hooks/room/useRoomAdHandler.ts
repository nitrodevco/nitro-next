import { RoomEngineRoomAdEvent, RoomObjectRoomAdEvent } from '@nitrodevco/nitro-api';

import { checkGameDirectory, openClientLink, trackEventLog } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoom } from '#base/context/room';
import { useSystemActions, useWindowActions } from '#base/context/system';

/** A click url that opens the games window. */
const NAVIGATOR_GAMES = 'NAVIGATOR_GAMES';

/** A double-click url naming a catalogue page to open. */
const CATALOG_PAGE_PREFIX = 'CATALOG_PAGE:';

/**
 * A furni with an ad on it being clicked or hovered. What the logic's own click url asks for is done
 * here, then each event is raised as a `RoomEngineRoomAdEvent` on the room, which `RoomAdWidget`
 * answers with the ad's web page and its tooltip.
 *
 * `RORAE_ROOM_AD_LOAD_IMAGE` never arrives: the branding logic downloads its own image.
 */
export const useRoomAdHandler = () => {
    const room = useRoom();
    const { showWindow } = useWindowActions();
    const { setToolbarMenu } = useSystemActions();
    const { send } = useWebSocketContext();

    /** What a click on the toolbar's games icon does, whether the toolbar shows the icon or not. */
    const toggleGames = () => {
        setToolbarMenu(undefined);
        checkGameDirectory(send);
        trackEventLog(send, 'Toolbar', 'GAMES', 'client.toolbar.clicked');
    };

    const handleRoomAdEvent = (event: RoomObjectRoomAdEvent) => {
        if (!room) return;

        let type: string | undefined = undefined;

        switch (event.type) {
            case RoomObjectRoomAdEvent.ROOM_AD_FURNI_CLICK:
                if (event.clickUrl === NAVIGATOR_GAMES) toggleGames();
                else if (event.clickUrl !== '') openClientLink(send, event.clickUrl);

                type = RoomEngineRoomAdEvent.FURNI_CLICK;
                break;
            case RoomObjectRoomAdEvent.ROOM_AD_FURNI_DOUBLE_CLICK:
                if (event.clickUrl && (event.clickUrl.indexOf(CATALOG_PAGE_PREFIX) === 0)) showWindow('catalog', { pageName: event.clickUrl.substring(CATALOG_PAGE_PREFIX.length) });

                type = RoomEngineRoomAdEvent.FURNI_DOUBLE_CLICK;
                break;
            case RoomObjectRoomAdEvent.ROOM_AD_TOOLTIP_SHOW:
                type = RoomEngineRoomAdEvent.TOOLTIP_SHOW;
                break;
            case RoomObjectRoomAdEvent.ROOM_AD_TOOLTIP_HIDE:
                type = RoomEngineRoomAdEvent.TOOLTIP_HIDE;
                break;
        }

        if (!type) return;

        room.dispatchEvent(new RoomEngineRoomAdEvent(type, room.roomId, event.objectId, room.getRoomObjectCategoryForType(event.objectType)));
    };

    return { handleRoomAdEvent };
};
