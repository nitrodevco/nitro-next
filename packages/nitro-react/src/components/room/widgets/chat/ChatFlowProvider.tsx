import { IVector3D, RoomChatModeType, RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';
import { GetRenderer, GetTicker, GetTickerFrameTime } from '@nitrodevco/nitro-renderer';
import { Point, PointData, Ticker } from 'pixi.js';
import { ReactNode, useEffect, useMemo, useRef } from 'react';

import { ChatBubbleMotion, ChatFlowClock, ChatFlowStage, chatScreenPoint, IChatFlowHost, IChatFlowSettings } from '#base/chat';
import { useRoom, useRoomChatActions } from '#base/context/room';
import { useUserStore } from '#base/context/user';
import { ChatFlowContext, ChatFlowContextValue, useRoomObjectSelect } from '#base/hooks';
import { useLatest } from '#base/theme';

/** `ChatFlowViewer._Str_22565` / `_chatAreaVsScreenSize` - new bubbles appear a quarter of the way down the screen. */
const DEFAULT_CHAT_AREA_HEIGHT = 230;
const CHAT_AREA_VS_SCREEN_SIZE = 0.25;

interface ChatFlowProviderProps {
    children?: ReactNode;
}

/**
 * The Flash `HabboFreeFlowChat` + `ChatFlowViewer` as a provider: owns the FreeFlow simulation
 * (`ChatFlowStage`) for the current room, advances it and every registered bubble's motion
 * from the shared ticker by the real time that passed (`ChatFlowClock`, which also catches up
 * the time a hidden page ran no frames), keeps the flow glued to the room horizontally as the canvas pans,
 * and projects room locations to the screen for the bubbles. Bubbles register themselves once
 * laid out (`useChatFlow().addBubble`) and are dropped from the store when the simulation is
 * done with them.
 */
export const ChatFlowProvider = ({ children }: ChatFlowProviderProps) => {
    const room = useRoom();
    const chatMode = useUserStore(x => x.chatMode);
    const chatBubbleWidth = useUserStore(x => x.chatBubbleWidth);
    const chatScrollSpeed = useUserStore(x => x.chatScrollSpeed);
    const { removeChatBubble } = useRoomChatActions();
    const { selectObject } = useRoomObjectSelect();
    const settings = useMemo<IChatFlowSettings>(() => ({ mode: chatMode, bubbleWidth: chatBubbleWidth, scrollSpeed: chatScrollSpeed }), [ chatMode, chatBubbleWidth, chatScrollSpeed ]);
    const settingsRef = useLatest(settings);
    const stageRef = useRef<ChatFlowStage | null>(null);
    const clockRef = useRef<ChatFlowClock | null>(null);
    const bubblesRef = useRef<Set<ChatBubbleMotion>>(new Set());
    const lastCanvasOffsetXRef = useRef(0);
    const lastAddedRoomIdRef = useRef(-1);

    const host = useMemo<IChatFlowHost>(() => ({
        get chatSettings() {
            return settingsRef.current;
        },
        get isLineByLineMode() {
            return settingsRef.current.mode === RoomChatModeType.Old;
        },
        get chatAreaHeight() {
            const height = GetRenderer().screen.height;

            return (height > 0) ? (height * CHAT_AREA_VS_SCREEN_SIZE) : DEFAULT_CHAT_AREA_HEIGHT;
        },
        get stageWidth() {
            return GetRenderer().screen.width;
        },
        get stageHeight() {
            return GetRenderer().screen.height;
        },
        getCanvasOffset: (roomId: number): PointData | undefined => {
            if (!room || (room.roomId !== roomId)) return undefined;

            return room.getRoomInstanceRenderingCanvasOffset();
        },
        // `HabboFreeFlowChat.getScreenPointFromRoomLocation`.
        getUserScreenLocation: (roomId: number, location: IVector3D | undefined): Point => {
            const canvas = room?.canvas;

            if (!room || !canvas) return new Point(0, 0);

            return chatScreenPoint(canvas, room.getRoomInstanceRenderingCanvasOffset(), location);
        },
        getUnitLocation: (roomId: number, objectId: number): IVector3D | undefined => {
            if (!room || (room.roomId !== roomId)) return undefined;

            return room.getRoomObject(objectId, RoomObjectCategoryEnum.Unit)?.getLocation();
        },
        onBubbleRemoved: bubble => removeChatBubble(bubble.id),
    }), [ room, removeChatBubble ]);

    const selectObjectRef = useLatest(selectObject);

    // `ChatFlowStage.refreshSettings`: the mode and the scroll speed go on from here, with the bubbles already in the flow.
    useEffect(() => {
        stageRef.current?.updateSettings();
    }, [ settings ]);

    useEffect(() => {
        const stage = new ChatFlowStage(host);
        const bubbles = bubblesRef.current;

        const step = (elapsedMs: number) => {
            stage.update(elapsedMs);

            // `ChatFlowViewer.update`: when the room canvas pans, every bubble's pan offset follows.
            const offset = host.getCanvasOffset(lastAddedRoomIdRef.current);

            if (offset) {
                if ((offset.x !== lastCanvasOffsetXRef.current) && bubbles.size) {
                    for (const bubble of bubbles) bubble.roomPanOffsetX = offset.x;
                }

                lastCanvasOffsetXRef.current = offset.x;
            }

            for (const bubble of bubbles) bubble.update(elapsedMs);
        };

        // The flow runs on the real time since its last update, not the ticker's capped `deltaMS`, so
        // the time a hidden page ran no frames is caught up on the first frame back.
        const clock = new ChatFlowClock(performance.now(), step, () => stage.hasBubbles);

        stageRef.current = stage;
        clockRef.current = clock;

        const tick = (ticker: Ticker) => clock.advanceTo(GetTickerFrameTime(ticker));

        const onResize = () => stage.resize();

        GetTicker().add(tick);
        GetRenderer().on('resize', onResize);

        return () => {
            GetTicker().remove(tick);
            GetRenderer().off('resize', onResize);

            stage.dispose();

            if (stageRef.current === stage) stageRef.current = null;
            if (clockRef.current === clock) clockRef.current = null;

            bubbles.clear();
        };
    }, [ host ]);

    // Nothing of the settings goes in here: a new value registers every bubble again, and one that
    // leaves the flow leaves the store with it - the whole chat went when a setting changed.
    const value = useMemo<ChatFlowContextValue>(() => ({
        host,
        selectBubbleUser: (objectId: number) => selectObjectRef.current(objectId, RoomObjectCategoryEnum.Unit),
        addBubble: (bubble: ChatBubbleMotion) => {
            const stage = stageRef.current;

            if (!stage || bubblesRef.current.has(bubble)) return;

            clockRef.current?.catchUpTo(bubble.timestamp);

            const position = stage.addBubble(bubble);

            bubblesRef.current.add(bubble);
            bubble.roomPanOffsetX = lastCanvasOffsetXRef.current;
            bubble.setPosition(position.x, position.y);
            bubble.updatePointerPosition();

            lastAddedRoomIdRef.current = bubble.roomId;
        },
        removeBubble: (bubble: ChatBubbleMotion) => {
            bubblesRef.current.delete(bubble);
            stageRef.current?.removeBubble(bubble);
        },
    }), [ host ]);

    return (
        <ChatFlowContext value={value}>
            {children}
        </ChatFlowContext>
    );
};
