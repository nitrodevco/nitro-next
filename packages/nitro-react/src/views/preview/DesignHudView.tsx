/**
 * The room screen in the preview host's design window (template `hud`): the HUD as a player sees it
 * in a room, drawn by the game's own views with sample state. Each piece is its own template window,
 * so a press names the window it hit and a patch made from it changes that window. Nothing is sent.
 * Not a Flash feature.
 */
import { AvatarGenderType, IRoom, IRoomUserData, RoomChatTypeEnum, RoomObjectCategoryEnum, RoomObjectUserType } from '@nitrodevco/nitro-api';
import { useEffect, useLayoutEffect } from 'react';

import { ChatBubbleData } from '#base/chat';
import { useSystemActions, useTranslation } from '#base/context/system';
import { UiFlagEnum } from '#base/context/user';
import { useChatBubbleVisual } from '#base/hooks';
import { fillSampleRoom } from '#base/preview/designSamples';
import { designState, HUD_WINDOW } from '#base/preview/designStates';
import { Box } from '#base/theme';
import { NotificationsBubble } from '#base/views/notifications/NotificationsBubble';
import { PurseTemplateView } from '#base/views/purse/PurseTemplateView';
import { ChatBubbleBody } from '#base/views/room-widgets/chat/ChatBubbleBody';
import { RoomChatInputView } from '#base/views/room-widgets/chat-input/RoomChatInputView';
import { InfostandUserView } from '#base/views/room-widgets/object-infostand/InfostandUserView';
import { RoomInfoView } from '#base/views/room-widgets/room-info/RoomInfoView';
import { ROOM_TOOLS_INFO_MARGIN, roomToolsRight } from '#base/views/room-widgets/room-tools/roomToolsGeometry';
import { RoomToolsInfoView } from '#base/views/room-widgets/room-tools/RoomToolsInfoView';
import { RoomToolsView } from '#base/views/room-widgets/room-tools/RoomToolsView';
import { ToolbarView } from '#base/views/toolbar/ToolbarView';

import { DesignInfostandView } from './DesignInfostandView';

const none = () => undefined;

/** Activity point types: duckets (0) and diamonds (5). */
const ACTIVITY_POINTS = { 0: 1250, 5: 75 };

const FIGURE = 'hr-115-42.hd-195-19.ch-3030-82.lg-275-1408.fa-1201.ca-1804-64';

const ROOM_NAME = 'Sunset Cafe';
const ROOM_TAGS = [ 'cafe', 'chill' ];

/** The user the user infostand shows: in the room as object 1. */
const SAMPLE_USER_OBJECT = 1;

const SAMPLE_USER = {
    id: SAMPLE_USER_OBJECT,
    objectId: SAMPLE_USER_OBJECT,
    category: RoomObjectCategoryEnum.Unit,
    name: 'Bonnie',
    userType: RoomObjectUserType.User,
    gender: AvatarGenderType.Female,
    figure: 'hr-515-33.hd-600-1.ch-635-70.lg-716-66-62.sh-735-68',
    custom: 'Coffee first',
    webID: 1,
    activityPoints: 1250,
    groupId: 0,
    groupName: '',
    groupStatus: 0,
    ownerId: 0,
    ownerName: '',
    rarityLevel: 0,
    hasSaddle: false,
    isRiding: false,
    canBreed: false,
    canHarvest: false,
    canRevive: false,
    hasBreedingPermission: false,
    petLevel: 0,
    petPosture: '',
    botSkills: [],
    isModerator: false,
} as IRoomUserData;

/**
 * A room with the sample user's avatar, as the chat input is drawn only in one. The infostand reads
 * no more of the avatar than this (an empty model: no rights, carries nothing, stands).
 */
const SAMPLE_ROOM = {
    roomId: 1,
    eventDispatcher: { addEventListener: () => undefined, removeEventListener: () => undefined },
    getRoomObject: (objectId: number) => ((objectId === SAMPLE_USER_OBJECT) ? { instanceId: 1, model: { updateCounter: 0, getValue: () => undefined } } : undefined),
} as unknown as IRoom;

/** The lines said, placed as the room's chat draws them: from the top, a bubble's height apart. */
const LINES: { name: string; text: string; color: number; x: number; y: number }[] = [
    { name: 'Bonnie', text: 'Welcome to the cafe!', color: 0xe8b26a, x: 330, y: 60 },
    { name: 'Frank', text: 'Anyone up for a game?', color: 0x7fb2e5, x: 420, y: 86 },
];

/** A sample line's bubble: the default style, a forced speaker. */
const lineData = (index: number): ChatBubbleData => ({
    id: -100 - index,
    roomId: 1,
    objectId: -1,
    text: LINES[index].text,
    chatType: RoomChatTypeEnum.Speak,
    styleId: 0,
    links: [],
    userLocation: undefined,
    timestamp: 0,
    extraParam: 0,
    forcedUserName: LINES[index].name,
    forcedFigure: FIGURE,
    forcedColor: LINES[index].color,
});

const ChatLine = ({ index }: { index: number }) => {
    const { style, layout, backgroundTexture, shownFaceTexture, render } = useChatBubbleVisual(lineData(index), 350, { preview: true });

    if (!style || !layout || !backgroundTexture) return null;

    return (
        <pixiContainer
            x={LINES[index].x}
            y={LINES[index].y}
            eventMode="none"
        >
            <ChatBubbleBody
                style={style}
                layout={layout}
                backgroundTexture={backgroundTexture}
                shownFaceTexture={shownFaceTexture}
                render={render}
            />
        </pixiContainer>
    );
};

/** Fills the stores as the packets would in a room, and puts them back when the view goes. */
const useRoomSample = () => {
    useLayoutEffect(() => fillSampleRoom({
        user: {
            name: 'Me',
            figure: FIGURE,
            credits: 3820,
            activityPoints: ACTIVITY_POINTS,
            clubSubscription: { clubDays: 23, clubPeriods: 2, isVip: true, pastClubDays: 400, pastVipDays: 400, isExpiring: false, minutesUntilExpiration: 33120, minutesSinceLastModified: 0 },
        },
        uiFlags: UiFlagEnum.FriendBarExpanded,
        room: { room: SAMPLE_ROOM, usersByRoomObjectId: { [SAMPLE_USER_OBJECT]: SAMPLE_USER } },
    }), []);
};

export const DesignHudView = ({ state }: { state: string }) => {
    const shown = designState(HUD_WINDOW, state)?.tab ?? 'room';
    const t = useTranslation();
    const { setToolbarMenu } = useSystemActions();

    useRoomSample();

    useEffect(() => {
        setToolbarMenu((shown === 'memenu') ? 'me' : undefined);
    }, [ shown ]);

    return (
        <>
            {LINES.map((line, index) => (
                <ChatLine
                    key={line.name}
                    index={index}
                />
            ))}
            {/*
             * Where `extension_grid` sits (`MainView`): top right, with the purse's -38 taken in as
             * padding.
             */}
            <Box layout={{ position: 'absolute', top: 0, right: 0, marginRight: 3, width: 230, paddingLeft: 38, flexDirection: 'column', alignItems: 'flex-start' }}>
                <PurseTemplateView />
            </Box>
            <NotificationsBubble
                item={{ key: 1, text: t('notifications.friend_online', '', { name: 'Frank' }), style: 'friendonline', layout: 'friendonline', image: undefined, internalLink: undefined, options: { figure: FIGURE }, fading: false }}
                frame={{ margin: 230, swipe: 0, blend: 1 }}
                zIndex={0}
                onHover={none}
                onClick={none}
                onSwipe={none}
                isDisplayed={() => true}
                onMeasure={none}
            />
            <RoomToolsView
                buttons={[ 'button_settings', 'button_chat_history', 'button_like', 'button_camera', 'button_share' ].map(key => ({ key, onPress: none }))}
                zoomLevel={1}
                canZoomIn
                canZoomOut={false}
                onZoomIn={none}
                onZoomOut={none}
                canGoBack
                canGoForward={false}
                canOpenHistory
                onGoBack={none}
                onGoForward={none}
                onToggleHistory={none}
                collapsed={false}
                onToggleCollapsed={none}
            />
            <RoomToolsInfoView
                open
                roomName={ROOM_NAME}
                ownerLine="By Bonnie"
                tags={ROOM_TAGS}
                left={roomToolsRight(false) + ROOM_TOOLS_INFO_MARGIN}
                onSelectTag={none}
                onPress={none}
            />
            {(shown === 'roominfo') && (
                <RoomInfoView
                    roomName={ROOM_NAME}
                    description="Coffee, cake and good company."
                    ownerName="Bonnie"
                    showOwner
                    tags={ROOM_TAGS}
                    rating={12}
                    ranking={0}
                    thumbnailUrl=""
                    showThumbnail={false}
                    canAddThumbnail={false}
                    onAddThumbnail={none}
                    showEmbed={false}
                    embedSrc=""
                    groupId={0}
                    groupName=""
                    groupBadgeUrl=""
                    onGroupInfo={none}
                    isHome={false}
                    isFavourite={false}
                    canFavourite
                    canRate
                    canEditRoomSettings={false}
                    canEditRoomFilter={false}
                    canStaffPick={false}
                    isStaffPicked={false}
                    canMuteAll={false}
                    allInRoomMuted={false}
                    canEditFloorPlan={false}
                    canManageRaidProtection={false}
                    canReport
                    canRemoveRights={false}
                    onOpenOwnerProfile={none}
                    onSelectTag={none}
                    onRate={none}
                    onToggleFavourite={none}
                    onMakeHome={none}
                    onRemoveRights={none}
                    onRoomSettings={none}
                    onRaidProtection={none}
                    onRoomFilter={none}
                    onReport={none}
                    onFloorPlanEditor={none}
                    onToggleStaffPick={none}
                    onMuteAll={none}
                    onClose={none}
                />
            )}
            {(shown === 'user') && (
                // The infostand's corner (`RoomWidgets`): bottom right, over the toolbar.
                <Box layout={{ position: 'absolute', right: 4, bottom: 58 }}>
                    <InfostandUserView
                        objectData={{ objectId: SAMPLE_USER_OBJECT, category: RoomObjectCategoryEnum.Unit }}
                        onClose={none}
                    />
                </Box>
            )}
            {((shown === 'room') || (shown === 'roominfo')) && <DesignInfostandView state="visitor" />}
            <ToolbarView />
            {/* Drawn after the toolbar because it sits inside it when it fits (`MainView`). */}
            <RoomChatInputView />
        </>
    );
};
