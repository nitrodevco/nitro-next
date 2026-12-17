import { NoobnessLevelEnum } from '@nitrodevco/nitro-api';
import { RateFlatComposer, SetUIFlagsComposer } from '@nitrodevco/nitro-packets';
import { useEffect, useLayoutEffect, useState } from 'react';

import { forwardToRoom, openClientLink, searchRoomTag } from '#base/commands';
import { useChatHistoryActions } from '#base/context/chat-history';
import { useWebSocketContext } from '#base/context/communication';
import { useNavigatorActions, useNavigatorStore } from '#base/context/navigator';
import { useCinematicRunning } from '#base/context/room';
import { useConfigBoolean, useConfigValue, useTranslation, useWindowActions } from '#base/context/system';
import { UiFlagEnum, useRoomToolsCollapsed, useUserActions, useUserStore } from '#base/context/user';
import { useWiredStore } from '#base/context/wired';
import { useRoomZoom } from '#base/hooks';
import { useLatest } from '#base/theme';
import { RoomShareView } from '#base/views/room-widgets/room-tools/RoomShareView';
import { ROOM_TOOLS_INFO_MARGIN, roomToolsRight } from '#base/views/room-widgets/room-tools/roomToolsGeometry';
import { RoomToolsHistoryView } from '#base/views/room-widgets/room-tools/RoomToolsHistoryView';
import { RoomToolsInfoView } from '#base/views/room-widgets/room-tools/RoomToolsInfoView';
import { RoomToolsButton, RoomToolsView } from '#base/views/room-widgets/room-tools/RoomToolsView';

/** `RoomToolsCtrlBase`'s default for `room.enter.info.collapse.delay`. */
const DEFAULT_INFO_COLLAPSE_DELAY = 5000;

/** `RateFlatMessageComposer(1)` - the like button only ever adds one. */
const LIKE_POINTS = 1;

/**
 * The room tools: the column in the bottom-left corner, the card that names the room on the way
 * in, the visit-history list, and the share panel.
 *
 * Whether the column is open is an account preference rather than a client one - Flash kept it in
 * bit 2 of the session's `uiFlags` - so opening or closing it tells the server. The preference only
 * says where it starts: `RoomToolsWidget`'s constructor collapses it for anyone still new
 * (`isNoob`) or who left it shut, and from then on its own strip opens and shuts it
 * (`RoomToolsToolbarCtrl.onWindowEvent`: `setCollapsed(!isCollapsed)`, then `setRoomToolsState`).
 *
 * A cinematic sequence takes the tools away (build 140's `RoomToolsWidget._roomToolsToolbarCtrl3`):
 * the column shut, the history list and the card gone with it. They come back shut.
 */
export const RoomToolsWidget = () => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const { toggleOpen: toggleChatHistory } = useChatHistoryActions();
    const currentRoomInfo = useNavigatorStore(x => x.enteredRoom?.info);
    // Read when a room is entered, not followed: the constructor's look at the account.
    const accountRef = useLatest({ noobnessLevel: useUserStore(x => x.noobnessLevel), uiFlags: useUserStore(x => x.uiFlags) });
    const roomVisitHistory = useNavigatorStore(x => x.roomVisitHistory);
    const roomVisitIndex = useNavigatorStore(x => x.roomVisitIndex);
    const canRateCurrentRoom = useNavigatorStore(x => x.canRateCurrentRoom);
    const collapsed = useRoomToolsCollapsed();
    const hasWiredAchievements = useWiredStore(x => x.wiredAchievements.length > 0);
    const { setUiFlag, setRoomToolsCollapsed } = useUserActions();
    const { stepRoomVisitHistory, setRoomRating } = useNavigatorActions();
    const { toggleWindow } = useWindowActions();
    const { level, canZoomIn, canZoomOut, zoomIn, zoomOut } = useRoomZoom();

    const infoEnabled = useConfigBoolean('room.enter.info.enabled');
    const infoDelay = useConfigValue<number>('room.enter.info.collapse.delay') ?? DEFAULT_INFO_COLLAPSE_DELAY;
    const urlPrefix = useConfigValue<string>('url.prefix') ?? '';
    const thumbnailUrlBase = useConfigValue<string>('navigator.thumbnail.url_base') ?? '';
    const userHash = useConfigValue<string>('user.hash') ?? '';

    const [ historyOpen, setHistoryOpen ] = useState(false);
    const [ shareOpen, setShareOpen ] = useState(false);
    const [ info, setInfo ] = useState({ roomId: 0, visible: false });

    const roomId = currentRoomInfo?.roomId ?? 0;
    const cinematicRunning = useCinematicRunning();

    // A different room is a different card, and it starts out showing.
    if (roomId !== info.roomId) setInfo({ roomId, visible: infoEnabled && !!roomId });

    // `RoomToolsWidget`'s constructor: each room's tools start shut for anyone still new, else as the account left them.
    useLayoutEffect(() => {
        if (!roomId) return;

        const { noobnessLevel, uiFlags } = accountRef.current;

        setRoomToolsCollapsed((Number(noobnessLevel) !== Number(NoobnessLevelEnum.NotNoob)) || !(uiFlags & UiFlagEnum.RoomToolsExpanded));
    }, [ roomId, setRoomToolsCollapsed ]);

    useLayoutEffect(() => {
        if (cinematicRunning) setRoomToolsCollapsed(true);
    }, [ cinematicRunning, roomId, setRoomToolsCollapsed ]);

    if (cinematicRunning && historyOpen) setHistoryOpen(false);
    if (cinematicRunning && info.visible) setInfo({ ...info, visible: false });

    /*
     * The card announces the room on the way in and slides away again by itself, on Flash's
     * `collapseAfterDelay` timer.
     */
    useEffect(() => {
        if (!info.visible) return;

        const timer = setTimeout(() => setInfo(previous => ({ ...previous, visible: false })), infoDelay);

        return () => {
            clearTimeout(timer);
        };
    }, [ info.visible, info.roomId, infoDelay ]);

    const toggleCollapsed = () => {
        setHistoryOpen(false);
        setRoomToolsCollapsed(!collapsed);
        send(new SetUIFlagsComposer({ flags: setUiFlag(UiFlagEnum.RoomToolsExpanded, collapsed) }));
    };

    const goTo = (direction: -1 | 1) => {
        const entry = stepRoomVisitHistory(direction);

        if (entry) forwardToRoom(send, entry.roomId);
    };

    const likeRoom = () => {
        send(new RateFlatComposer({ points: LIKE_POINTS }));
        // The server does not answer a like, so the button is retired here.
        setRoomRating(0, false);
    };

    const embedCode = t('navigator.embed.src', '', {
        roomType: 'private',
        roomId: String(roomId),
        embedCode: userHash,
    });
    const directLink = `${urlPrefix}/room/${roomId}`;

    const buttons: RoomToolsButton[] = [];

    // `RoomToolsWidget.onAchievementsUpdated`: `setAchievementsButton(achievements.length > 0)` on
    // `WiredEnvironment`'s list; the press opens the achievements on the room's wired ones.
    if (hasWiredAchievements) buttons.push({
        key: 'button_achievements',
        onPress: () => openClientLink(send, 'questengine/achievements/wired_games'),
    });

    buttons.push(
        {
            key: 'button_settings',
            // `RoomToolsWidgetHandler.toggleRoomInfoWindow`.
            onPress: () => toggleWindow('room_info'),
        },
    );

    // `RoomToolsWidget`: `setChatHistoryButton(freeFlowChat != null)` - the history belongs to the free flow chat, always there.
    buttons.push({
        key: 'button_chat_history',
        // `toggleVisibility`.
        onPress: toggleChatHistory,
    });

    if (canRateCurrentRoom) buttons.push({
        key: 'button_like',
        onPress: likeRoom,
    });

    buttons.push({
        key: 'button_share',
        onPress: () => {
            // Flash put the snippet on the clipboard as it opened the panel.
            if (!shareOpen) void navigator.clipboard?.writeText(embedCode).catch(() => undefined);

            setShareOpen(prev => !prev);
        },
    });

    // The history list drops the repeats, so a room visited twice appears once.
    const historyEntries = roomVisitHistory.filter((entry, index) =>
        roomVisitHistory.findIndex(other => other.roomId === entry.roomId) === index);

    if (cinematicRunning) return null;

    return (
        <>
            <RoomToolsView
                buttons={buttons}
                zoomLevel={level}
                canZoomIn={canZoomIn}
                canZoomOut={canZoomOut}
                onZoomIn={zoomIn}
                onZoomOut={zoomOut}
                canGoBack={roomVisitIndex > 0}
                canGoForward={(roomVisitIndex >= 0) && (roomVisitIndex < roomVisitHistory.length - 1)}
                canOpenHistory={historyEntries.length > 1}
                onGoBack={() => goTo(-1)}
                onGoForward={() => goTo(1)}
                onToggleHistory={() => setHistoryOpen(prev => !prev)}
                collapsed={collapsed}
                onToggleCollapsed={toggleCollapsed}
                history={historyOpen && (
                    <RoomToolsHistoryView
                        entries={historyEntries}
                        onSelect={(selectedRoomId) => {
                            setHistoryOpen(false);
                            forwardToRoom(send, selectedRoomId);
                        }}
                    />
                )}
            />
            {currentRoomInfo && (
                <RoomToolsInfoView
                    open={info.visible}
                    roomName={currentRoomInfo.name}
                    ownerLine={currentRoomInfo.showOwner
                        ? `${t('room.tool.room.owner.prefix', 'By')} ${currentRoomInfo.ownerName}`
                        : t('room.tool.public.room', 'Public room')}
                    tags={currentRoomInfo.tags}
                    left={roomToolsRight(collapsed) + ROOM_TOOLS_INFO_MARGIN}
                    onSelectTag={tag => searchRoomTag(send, tag)}
                    onPress={() => setInfo(previous => ({ ...previous, visible: false }))}
                />
            )}
            {shareOpen && (
                <RoomShareView
                    embedCode={embedCode}
                    directLink={directLink}
                    thumbnailUrl={thumbnailUrlBase.length ? `${thumbnailUrlBase}${roomId}.png` : ''}
                    onClose={() => setShareOpen(false)}
                />
            )}
        </>
    );
};
