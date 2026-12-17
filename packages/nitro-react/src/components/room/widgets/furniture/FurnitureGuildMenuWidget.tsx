import { NitroLogger, RoomObjectCategoryEnum, RoomObjectWidgetRequestEvent } from '@nitrodevco/nitro-api';
import { GuildFurniContextMenuInfoMessageType, JoinHabboGroupComposer } from '@nitrodevco/nitro-packets';
import { useEffect } from 'react';

import { goToRoom, openGroupInfo } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoomWidget, useRoomWidgetActions } from '#base/context/room';
import { useWiredStore } from '#base/context/wired';
import { FurnitureGuildMenuView } from '#base/views/room-widgets/furniture/FurnitureGuildMenuView';
import { wiredFurniMenuId } from '#base/wired';

import { RoomObjectMenuBubble } from '../object-menu/RoomObjectMenuBubble';

/**
 * The menu over a piece of guild furniture. The request handler asks about the guild as the
 * furni is used; nothing is shown until that answer names it, and the answer has to be about
 * this furni, since another one in the same room would answer too. It never shows over a menu the room's
 * wired put on the furni (build 140), which closes it.
 */
export const FurnitureGuildMenuWidget = () => {
    const request = useRoomWidget<GuildFurniContextMenuInfoMessageType>(RoomObjectWidgetRequestEvent.GUILD_FURNI_CONTEXT_MENU);
    const { closeRoomWidget } = useRoomWidgetActions();
    const { send } = useWebSocketContext();

    const onClose = () => closeRoomWidget(RoomObjectWidgetRequestEvent.GUILD_FURNI_CONTEXT_MENU);

    const isUnderWiredMenu = useWiredStore(x => !!request && (x.furniContextMenu?.furniId === wiredFurniMenuId(request.objectId, request.category === RoomObjectCategoryEnum.Wall)));

    useEffect(() => {
        if (isUnderWiredMenu) closeRoomWidget(RoomObjectWidgetRequestEvent.GUILD_FURNI_CONTEXT_MENU);
    }, [ isUnderWiredMenu, closeRoomWidget ]);

    const data = request?.data;

    if (isUnderWiredMenu || !request || !data || (data.objectId !== request.objectId)) return null;

    return (
        <RoomObjectMenuBubble objectData={{ objectId: request.objectId, category: request.category }}>
            <FurnitureGuildMenuView
                guildName={data.guildName}
                isMember={data.userIsMember}
                hasForum={data.guildHasReadableForum}
                onJoin={() => {
                    send(new JoinHabboGroupComposer({ groupId: data.guildId }));
                    onClose();
                }}
                onHomeRoom={() => {
                    goToRoom(send, data.guildHomeRoomId);
                    onClose();
                }}
                onProfile={() => {
                    openGroupInfo(send, data.guildId);
                    onClose();
                }}
                onForum={() => {
                    // The forum is its own window, which the port has yet to build.
                    NitroLogger.events('RoomWidgetRequest', 'guild forum', data.guildId);
                    onClose();
                }}
            />
        </RoomObjectMenuBubble>
    );
};
