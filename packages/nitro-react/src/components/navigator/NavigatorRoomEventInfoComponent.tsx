import { RoomControllerLevelEnum } from '@nitrodevco/nitro-api';

import { openCatalogRoomAdsExtendPage, openClientLink, ROOM_AD_CATALOG_PAGE } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useNavigatorActions, useNavigatorStore } from '#base/context/navigator';
import { useIsInRoom, useOwnControllerLevel } from '#base/context/room';
import { useConfigBoolean, useConfigValue } from '#base/context/system';
import { ClientGates, useClientGate } from '#base/context/user';
import { Box } from '#base/theme';
import { NavigatorRoomEventInfoView } from '#base/views/navigator/NavigatorRoomEventInfoView';

/**
 * Whether the room event card is docked, and what its links do. It needs `eventinfo.enabled` and a
 * room session, and is kept off under the new identity's hidden UI (`new.identity` not 0 with
 * `new.identity.hide.ui`). It shows only while an event runs or for whoever may make one: the room's
 * owner, an event moderator, a room controller (`roomControllerLevel == 1`) or an admin of the
 * room's group, who may make an event but not change one.
 *
 * Pressing the card folds or unfolds a running event, or, with none, opens the room ads page. The
 * edit link toggles the event's settings window; the extend link opens the room ads page to extend
 * the event.
 *
 * It docks over the quest trackers and under the group banner.
 */
export const NavigatorRoomEventInfoComponent = () => {
    const roomEventData = useNavigatorStore(x => x.roomEventData);
    const canExtend = useNavigatorStore(x => x.roomEventExtendable);
    const expanded = useNavigatorStore(x => x.roomEventInfoExpanded);
    const isOwner = useNavigatorStore(x => x.currentRoomOwner);
    const enteredRoom = useNavigatorStore(x => x.enteredRoom);
    const settingsVisible = useNavigatorStore(x => x.roomEventSettingsVisible);
    const { setRoomEventInfoExpanded, setRoomEventSettingsVisible } = useNavigatorActions();
    const inRoom = useIsInRoom();
    const controllerLevel = useOwnControllerLevel();
    const eventMod = useClientGate(ClientGates.RoomEventModerator);
    const eventInfoEnabled = useConfigBoolean('eventinfo.enabled');
    const newIdentity = Number(useConfigValue<number>('new.identity') ?? 0);
    const newIdentityHidesUi = useConfigBoolean('new.identity.hide.ui');
    const { send } = useWebSocketContext();

    const enabled = eventInfoEnabled && ((newIdentity === 0) || !newIdentityHidesUi);
    const hasEvent = !!roomEventData;
    const canModify = isOwner || eventMod || (Number(controllerLevel) === Number(RoomControllerLevelEnum.Guest));

    const canCreate = canModify || (Number(controllerLevel) === Number(RoomControllerLevelEnum.GuildAdmin));

    if (!enabled || !inRoom || (!hasEvent && !canCreate)) return null;

    return (
        // `extension_grid` is 192 wide and lays its windows out from its left edge, so the 195 wide
        // card (its last 3 px are the background's shadow) starts where the trackers do and
        // overhangs them on the right.
        <Box layout={{ position: 'relative', marginTop: 2, flexShrink: 0, width: 192 }}>
            <NavigatorRoomEventInfoView
                eventName={roomEventData?.eventName}
                eventDescription={roomEventData?.eventDescription ?? ''}
                expanded={expanded}
                isOwner={isOwner}
                canModify={canModify}
                canCreate={canCreate}
                canExtend={canExtend}
                onBackgroundClick={() => {
                    if (hasEvent) setRoomEventInfoExpanded(!expanded);
                    else openClientLink(send, `catalog/open/${ROOM_AD_CATALOG_PAGE}`);
                }}
                onModify={() => setRoomEventSettingsVisible(!settingsVisible)}
                onExtend={() => {
                    if (!roomEventData) return;

                    openCatalogRoomAdsExtendPage({
                        name: roomEventData.eventName,
                        description: roomEventData.eventDescription,
                        roomName: enteredRoom?.info.name ?? '',
                        expirationTime: roomEventData.expirationDate,
                        categoryId: roomEventData.categoryId,
                        flatId: enteredRoom?.info.roomId ?? roomEventData.flatId,
                    });
                }}
            />
        </Box>
    );
};
