import { NitroLogger, RoomObjectVariableEnum, RoomObjectWidgetRequestEvent, RoomWidgetEnum } from '@nitrodevco/nitro-api';
import { GetGuestRoomComposer, GetGuildFurniContextMenuInfoComposer, GetJukeboxPlayListComposer, GetNowPlayingComposer, GetResolutionAchievementsComposer, GetUserSongDisksComposer, GetYoutubeDisplayStatusComposer, RentableSpaceStatusComposer, UseFurnitureComposer } from '@nitrodevco/nitro-packets';

import { ECOTRONBOX_OPENED_WIDGET, EcotronBoxOpenedData, openClientLink, openCraftingTable } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoom, useRoomStore, useRoomWidgetActions } from '#base/context/room';
import { useTranslation, useWindowActions } from '#base/context/system';
import { LayoutImage } from '#base/theme';
import { PRESENT_OPENED_WIDGET, PresentOpenedData, readFurnitureLink } from '#base/utils';

/**
 * Turns a room object's widget requests into room-store state, which the widget declaring that type
 * picks up (`handleRoomObjectWidgetRequestEvent`).
 *
 * The furniture logics dispatch these. `OPEN_WIDGET` reads its widget from `logic.widget`
 * (`RoomWidgetEnum`) and the context menu from `logic.contextMenu` (`ContextMenuEnum`), not from the
 * event, as in Flash.
 */
export const useRoomWidgetRequestHandler = () => {
    const room = useRoom();
    const { openRoomWidget, closeRoomWidget, closeRoomWidgetsForObject, setFurnitureContextMenu } = useRoomWidgetActions();
    // The opened gift card is on screen once its contents have arrived.
    const presentOpenedShowing = useRoomStore(x => !!(x.openWidgets[PRESENT_OPENED_WIDGET]?.data as PresentOpenedData | undefined)?.contents);
    // So is a prize box's card with the prize on it.
    const ecotronBoxOpenedShowing = useRoomStore(x => !!(x.openWidgets[ECOTRONBOX_OPENED_WIDGET]?.data as EcotronBoxOpenedData | undefined)?.contents);
    const { showSimpleAlert } = useWindowActions();
    const { send } = useWebSocketContext();
    const t = useTranslation();

    const handleRoomWidgetRequestEvent = (event: RoomObjectWidgetRequestEvent) => {
        if (!room) return;

        const category = room.getRoomObjectCategoryForType(event.objectType);
        const request = { type: event.type, objectId: event.objectId, category, objectType: event.objectType };

        switch (event.type) {
            // Tear-down doesn't say which widget it meant, so everything aimed at the object goes.
            case RoomObjectWidgetRequestEvent.CLOSE_WIDGET:
                closeRoomWidgetsForObject(event.objectId, category);
                return;
            case RoomObjectWidgetRequestEvent.OPEN_WIDGET: {
                const widget = room.getRoomObject(event.objectId, category)?.logic?.widget;

                if (!widget) return;

                openRoomWidget({ ...request, type: widget });

                // Neither of these keeps what it needs on the furni; the server has it.
                if (widget === RoomWidgetEnum.RENTABLESPACE) send(new RentableSpaceStatusComposer({ objectId: event.objectId }));

                if (widget === RoomWidgetEnum.CRAFTING) openCraftingTable(send);

                // A video display is asked what it can play and what it is playing.
                if (widget === RoomWidgetEnum.YOUTUBE) send(new GetYoutubeDisplayStatusComposer({ objectId: event.objectId }));

                return;
            }
            case RoomObjectWidgetRequestEvent.OPEN_FURNI_CONTEXT_MENU: {
                const menu = room.getRoomObject(event.objectId, category)?.logic?.contextMenu;

                if (!menu) return;

                setFurnitureContextMenu({ menu, objectId: event.objectId, category });
                return;
            }
            case RoomObjectWidgetRequestEvent.CLOSE_FURNI_CONTEXT_MENU:
                setFurnitureContextMenu(undefined);
                return;
            // A dimmer asking to be taken down is a close, not an open.
            case RoomObjectWidgetRequestEvent.WIDGET_REMOVE_DIMMER:
                closeRoomWidget(RoomObjectWidgetRequestEvent.DIMMER);
                return;
            /*
             * A scoreboard leaving its display state wants its board gone. Closing by object only
             * closes the board if it belongs to this furni, as Flash checked.
             */
            case RoomObjectWidgetRequestEvent.HIDE_HIGH_SCORE_DISPLAY:
                closeRoomWidgetsForObject(event.objectId, category);
                return;
            /*
             * A resolution trophy whose achievement was not reached in time only gets an alert. The
             * bundles carry the help window's copy of the `help_error_state` illustration, which has
             * the same bytes.
             */
            case RoomObjectWidgetRequestEvent.ACHIEVEMENT_RESOLUTION_FAILED:
                showSimpleAlert({
                    caption: t('resolution.failed.title'),
                    subtitle: t('resolution.failed.subtitle'),
                    message: t('resolution.failed.text'),
                    illustration: LayoutImage('habbo-window-manager-com/help_error_state.png'),
                });
                return;
            /*
             * The four below ask the server instead of opening anything: the dialog, if any, comes
             * with the answer.
             */
            case RoomObjectWidgetRequestEvent.ACHIEVEMENT_RESOLUTION_OPEN:
                // 0: whichever achievement the trophy is already set to.
                send(new GetResolutionAchievementsComposer({ objectId: event.objectId, selectedAchievementId: 0 }));
                return;
            case RoomObjectWidgetRequestEvent.GUILD_FURNI_CONTEXT_MENU: {
                const guildId = room.getRoomObject(event.objectId, category)
                    ?.model.getValue<number>(RoomObjectVariableEnum.FurnitureGuildCustomizedGuildId);

                send(new GetGuildFurniContextMenuInfoComposer({ objectId: event.objectId, guildId: guildId ?? 0 }));
                openRoomWidget(request);
                return;
            }
            /*
             * The jukebox editor needs three answers before it can show anything: what is in the
             * machine, what you own and what is playing.
             */
            case RoomObjectWidgetRequestEvent.JUKEBOX_PLAYLIST_EDITOR:
                send(new GetJukeboxPlayListComposer({}));
                send(new GetUserSongDisksComposer({}));
                send(new GetNowPlayingComposer({}));
                openRoomWidget(request);
                return;
            // A mystery box only starts a wait; the dialog appears when the server says it has.
            case RoomObjectWidgetRequestEvent.MYSTERYBOX_OPEN_DIALOG:
                send(new UseFurnitureComposer({ objectId: event.objectId, param: 0 }));
                openRoomWidget(request);
                return;
            case RoomObjectWidgetRequestEvent.ROOM_LINK: {
                const roomObject = room.getRoomObject(event.objectId, category);
                const roomId = parseInt(roomObject ? (readFurnitureLink(roomObject) ?? '') : '', 10);

                if (isNaN(roomId)) return;

                send(new GetGuestRoomComposer({ roomId, enterRoom: false, roomForward: false }));
                openRoomWidget(request);
                return;
            }
            /*
             * An internal link is not a dialog: it goes where the furni points
             * (`furniture_data.internalLink`, else `furniture_internal_link`). `openClientLink` logs
             * a link it cannot route.
             */
            case RoomObjectWidgetRequestEvent.INTERNAL_LINK: {
                const roomObject = room.getRoomObject(event.objectId, category);
                const link = roomObject ? readFurnitureLink(roomObject) : undefined;

                if (!link) return;

                openClientLink(send, link);
                return;
            }
            /*
             * Another gift's card takes down the opened card, and a gift still being opened stops
             * waiting for its contents. A prize box's card is only hidden, so a box still being
             * opened keeps waiting.
             */
            case RoomObjectWidgetRequestEvent.PRESENT:
                closeRoomWidget(PRESENT_OPENED_WIDGET);
                closeRoomWidget(RoomObjectWidgetRequestEvent.ECOTRONBOX);
                if (ecotronBoxOpenedShowing) closeRoomWidget(ECOTRONBOX_OPENED_WIDGET);
                openRoomWidget(request);
                return;
            /*
             * An ecotron box's card only hides the opened gift card, so a gift still being opened
             * keeps waiting and shows its contents when they come. It takes down the last box's
             * card, prize and all, and a box still being opened stops waiting.
             */
            case RoomObjectWidgetRequestEvent.ECOTRONBOX:
                if (presentOpenedShowing) closeRoomWidget(PRESENT_OPENED_WIDGET);
                closeRoomWidget(ECOTRONBOX_OPENED_WIDGET);
                openRoomWidget(request);
                return;
            default:
                // Opened by type, so a widget component declaring this type picks it up with no
                // change here. One that nothing renders stays in the store until the object tears
                // down, so the request is worth tracing.
                NitroLogger.events('RoomWidgetRequest', event.type, event.objectId);
                openRoomWidget(request);
        }
    };

    return { handleRoomWidgetRequestEvent };
};
