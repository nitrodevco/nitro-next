/**
 * Room canvas lifecycle and input bridge, including RoomEngine camera updates on each render tick.
 * Build 116's `RoomDesktop.canvasMouseHandler` sits between the pointer and the room: a press closes
 * the furni area menu (`_hideTransientSelectors`), a right click opens it, and a press held on the
 * own avatar may turn it (`roomAvatarTurnCommands`), the clicks after such a turn not reaching the room.
 * Its `mouseWheelHandler` turns the floor item being placed or moved, and with Ctrl zooms the room
 * about the pointer.
 */
import { IRoomObject, MouseEventType, RoomDragEvent, RoomDraggedEvent, RoomEngineEvent, RoomGeometryScaleType, RoomObjectMouseEvent, RoomRenderedEvent } from '@nitrodevco/nitro-api';
import { GetRenderer, GetRoomStage, GetTicker, GetTickerFrameTime, RoomAreaSelectionManager } from '@nitrodevco/nitro-renderer';
import { FederatedPointerEvent, FederatedWheelEvent, Point, Ticker } from 'pixi.js';
import { useEffect, useRef } from 'react';

import { attachCinematicCamera } from '#base/cinematic/cinematicSession';
import { clientModuleRoomPointer } from '#base/client-modules/createClientModuleApi';
import { animateRoomCanvasScale, AvatarTurnState, cancelAvatarTurn, clearChooserHighlight, closeFurniAreaMenu, getCurrentRoomCanvasZoomScale, hasSecondaryRooms, moveAvatarTurn, openFurniAreaMenu, pressAvatarTurn, releaseAvatarTurn, roomPlaneTileAt, secondaryRoomTileAt } from '#base/commands';
import { ClientModuleRoomPointerType } from '#base/context/client-modules';
import { useWebSocketContext } from '#base/context/communication';
import { getRoomObjectBeingPlaced, useRoom, useRoomMouseActions, useRoomStore } from '#base/context/room';
import { useConfigBoolean } from '#base/context/system';
import { useRoomCamera, useRotateActiveObjectPreview } from '#base/hooks';
import { ClientToStage, DOUBLE_CLICK_MS, useLatest } from '#base/theme';
import { getFlashWheelDelta, getNextZoomScale, getTimer, isOtherZoomScale } from '#base/utils';

import { roomCanvasPointerType } from './roomCanvasPointerType';
import { roomPointerPoint } from './roomPointerPoint';
import { touchPlacementDrop } from './touchPlacementDrop';

type MouseData = {
    mouseXY: { x: number; y: number };
    dragStartXY: { x: number; y: number };
    isDragged: boolean;
    wasDragged: boolean;
};

const DRAG_THRESHOLD: number = 15;

/**
 * Build 145's `shouldProcessZoomScroll`: a wheel step this small (a touchpad's) zooms at most once
 * per `ZOOM_SCROLL_COOLDOWN_MS`; a mouse notch (3) always does.
 */
const ZOOM_SCROLL_BYPASS_DELTA = 1;
const ZOOM_SCROLL_COOLDOWN_MS = 400;

/**
 * A touch while an object follows the pointer - placed from the inventory or the catalogue, or moved.
 * Flash's placement is a mouse's: the ghost follows the hover (`ROE_MOUSE_MOVE`) and a later click
 * drops it where the ghost is. A finger has no hover, so for it the press puts the ghost under the
 * finger, dragging moves it rather than the room, and lifting drops it there.
 */
const isTouchPlacing = (event: FederatedPointerEvent) => (event.pointerType === 'touch') && !!getRoomObjectBeingPlaced();

/** The room's mouse event types as a client module is told them (`api.room.onUnhandledPointer`). */
const MODULE_POINTER_TYPES: Record<string, ClientModuleRoomPointerType> = {
    [MouseEventType.MOUSE_MOVE]: 'move',
    [MouseEventType.MOUSE_DOWN]: 'down',
    [MouseEventType.MOUSE_UP]: 'up',
    [MouseEventType.MOUSE_CLICK]: 'click',
    [MouseEventType.DOUBLE_CLICK]: 'doubleClick',
    [MouseEventType.RIGHT_CLICK]: 'rightClick',
};

export const RoomCanvas = () => {
    const room = useRoom();
    const isDecorating = useRoomStore(x => x.isDecorating);
    const isPlayingGame = useRoomStore(x => x.isPlayingGame);
    const { updateRoomCamera } = useRoomCamera();
    // The ticker and the pointer listeners outlive renders; own-avatar targeting and follow settings,
    // and whether a drag may start (decorating, a game), must stay current.
    // Whether the press being handled is a finger placing an object (`isTouchPlacing`).
    const touchPlacingRef = useRef(false);

    const updateCameraRef = useLatest(updateRoomCamera);
    const isDecoratingRef = useLatest(isDecorating);
    const isPlayingGameRef = useLatest(isPlayingGame);
    const zoomEnabledRef = useLatest(useConfigBoolean('zoom.enabled'));
    const sendRef = useLatest(useWebSocketContext().send);
    const rotatePreviewRef = useLatest(useRotateActiveObjectPreview().rotateActiveObjectPreview);
    const { hasAndResetCursorUpdate, hasCursorOwners } = useRoomMouseActions();
    const mouseDataRef = useRef<MouseData>({
        mouseXY: { x: 0, y: 0 },
        dragStartXY: { x: 0, y: 0 },
        isDragged: false,
        wasDragged: false,
    });

    const handleRoomDragging = (
        x: number,
        y: number,
        type: string,
        altKey: boolean,
        ctrlKey: boolean,
        shiftKey: boolean,
    ) => {
        if (!room || !room.canvas || isPlayingGameRef.current) return false;

        const mouseData = mouseDataRef.current;

        // Build 140's `handleRoomDragging`: the cinematic camera has the room, which is not dragged.
        if (room.isCinematicCameraControlled) return false;

        if (room.areaSelection.areaSelectionState === RoomAreaSelectionManager.SELECTING) {
            mouseData.isDragged = false;
            mouseData.wasDragged = false;

            return false;
        }

        let offsetX = x - mouseData.mouseXY.x;
        let offsetY = y - mouseData.mouseXY.y;

        if (type === MouseEventType.MOUSE_DOWN) {
            // `RoomEngine.handleRoomDragging` (`isDecorateMode`): decorating, a press starts no room drag.
            // Nor does a finger placing an object: it drags the object, not the room (see `isTouchPlacing`).
            if (!altKey && !ctrlKey && !shiftKey && !isDecoratingRef.current && !touchPlacingRef.current) {
                mouseData.isDragged = true;
                mouseData.wasDragged = false;
                // The press's own position: a finger has no hover, so the last one seen is where the
                // previous touch ended, and the threshold would count from there.
                mouseData.dragStartXY = { x, y };
            }
        } else if (type === MouseEventType.MOUSE_UP) {
            if (mouseData.isDragged) {
                mouseData.isDragged = false;

                if (mouseData.wasDragged) room.dispatchEvent(new RoomDraggedEvent(room.roomId, -(room.canvas.screenOffsetX - room.canvas.temporaryOffsetX), -(room.canvas.screenOffsetY - room.canvas.temporaryOffsetY)));
            }
        } else if (type === MouseEventType.MOUSE_MOVE) {
            if (mouseData.isDragged) {
                if (!mouseData.wasDragged) {
                    offsetX = x - mouseData.dragStartXY.x;
                    offsetY = y - mouseData.dragStartXY.y;

                    if (
                        offsetX <= -DRAG_THRESHOLD
                        || offsetX >= DRAG_THRESHOLD
                        || offsetY <= -DRAG_THRESHOLD
                        || offsetY >= DRAG_THRESHOLD
                    ) {
                        mouseData.wasDragged = true;
                    }

                    offsetX = 0;
                    offsetY = 0;
                }

                if (!(offsetX == 0) || !(offsetY == 0)) {
                    mouseData.wasDragged = true;

                    room.dispatchEvent(new RoomDragEvent(room.roomId, -(room.canvas.screenOffsetX - offsetX), -(room.canvas.screenOffsetY - offsetY)));

                    /*
                     * `RoomEngine.handleRoomDragging` moves the canvas here, in the mouse event, so the
                     * frame's room render draws it there. Moved after that render instead, the room
                     * is drawn a frame behind everything placed over it (the menu and name bubbles),
                     * which then swim about over it for as long as the drag lasts.
                     */
                    room.setRoomInstanceRenderingCanvasOffset({ x: (room.canvas.screenOffsetX + offsetX), y: (room.canvas.screenOffsetY + offsetY) });
                }
            }
        } else if (type === MouseEventType.MOUSE_CLICK || type === MouseEventType.DOUBLE_CLICK) {
            mouseData.isDragged = false;

            if (mouseData.wasDragged) {
                mouseData.wasDragged = false;

                return true;
            }
        }

        return false;
    };

    /** What the room hit nothing with goes to the client modules listening (`api.room.onUnhandledPointer`): whether one took it. */
    const offerToClientModules = (x: number, y: number, type: string, altKey: boolean, ctrlKey: boolean, shiftKey: boolean) => {
        const pointerType = MODULE_POINTER_TYPES[type];

        if (!pointerType || !room?.canvas || !clientModuleRoomPointer.has()) return false;

        return clientModuleRoomPointer.offer({
            type: pointerType,
            x,
            y,
            altKey,
            ctrlKey,
            shiftKey,
            tile: roomPlaneTileAt(room.canvas, x, y),
            secondaryTile: hasSecondaryRooms() ? secondaryRoomTileAt(x, y) : undefined,
        });
    };

    const dispatchMouseEvent = (
        x: number,
        y: number,
        type: string,
        altKey: boolean,
        ctrlKey: boolean,
        shiftKey: boolean,
        buttonDown: boolean,
    ) => {
        if (!room?.canvas) return;

        // `RoomEngine.handleRoomCanvasMouseEvent`: a click with Ctrl and Alt zooms in on the pointer, and out
        // with Shift held as well - `setRoomCanvasScale`, which wants `zoom.enabled` and rests on 0.5 or a whole scale.
        if ((type === MouseEventType.MOUSE_CLICK) && ctrlKey && altKey) {
            if (!zoomEnabledRef.current || !room.isManualZoomAllowed) return;

            // Build 140: the user's own zoom ends the cinematic camera's.
            room.dispatchEvent(new RoomEngineEvent(RoomEngineEvent.CINEMATIC_CAMERA_MANUAL_ZOOM, room.roomId));

            const scale = room.canvas.scale;
            const next = shiftKey ? (scale >> 1) : ((scale < 1) ? 1 : (scale << 1));

            room.canvas.setScale((next < 1) ? 0.5 : Math.floor(next), new Point(x, y));
            room.dispatchEvent(new RoomEngineEvent(RoomEngineEvent.ROOM_ZOOMED, room.roomId));

            return;
        }

        const sprite = room.getRoomOverlayIconSprite();

        if (sprite) {
            const rectangle = sprite.getLocalBounds();

            sprite.x = x - rectangle.width / 2;
            sprite.y = y - rectangle.height / 2;
        }

        // `RoomEngine.handleMouseEvent`: the click that ends an area drag finishes the selection (its
        // callback hands the area to whoever asked for it - a wired "in area" box, the area hide furni)
        // and is not handled as anything else: it neither walks nor selects.
        if (type === MouseEventType.MOUSE_CLICK && room.areaSelection.finishSelecting()) {
            mouseDataRef.current.mouseXY = { x, y };

            return;
        }

        if (
            !handleRoomDragging(x, y, type, altKey, ctrlKey, shiftKey)
            && !room.canvas.handleMouseEvent(x, y, type, altKey, ctrlKey, shiftKey, buttonDown)
            && !offerToClientModules(x, y, type, altKey, ctrlKey, shiftKey)
        ) {
            let eventType: string = '';

            if (type === MouseEventType.MOUSE_CLICK) eventType = RoomObjectMouseEvent.CLICK;
            else if (type === MouseEventType.MOUSE_MOVE) eventType = RoomObjectMouseEvent.MOUSE_MOVE;
            else if (type === MouseEventType.MOUSE_DOWN) eventType = RoomObjectMouseEvent.MOUSE_DOWN;
            else if (type === MouseEventType.MOUSE_UP) eventType = RoomObjectMouseEvent.MOUSE_UP;

            room.eventHandler.handleRoomObjectEvent(new RoomObjectMouseEvent(
                eventType,
                room.getRoomObjectRoom() as IRoomObject,
                -1,
                altKey,
                ctrlKey,
                shiftKey,
                buttonDown,
            ));
        }

        mouseDataRef.current.mouseXY = { x, y };
    };

    useEffect(() => {
        if (!room) return;

        let canvas = room.canvas;

        // The stage's size, which is the window's in stage pixels (`PixiApplicationRoot`).
        const width = Math.floor(GetRenderer().screen.width);
        const height = Math.floor(GetRenderer().screen.height);

        if (!canvas) {
            canvas = room.getRoomCanvas(width, height, RoomGeometryScaleType.ZoomedIn);

            if (canvas.master) GetRoomStage().addChild(canvas.master);
        } else {
            canvas.initialize(width, height);
        }

        const renderer = GetRenderer();
        const container = canvas.master;

        if (!container) return;

        updateCameraRef.current(-1);

        const cinematic = attachCinematicCamera(room, (...args) => sendRef.current(...args));

        const resizeCanvas = () => {
            if (!room.canvas) return;

            const width = Math.floor(renderer.screen.width);
            const height = Math.floor(renderer.screen.height);

            /*
             * `RoomEngine.modifyRoomCanvas` only re-initializes the canvas; the next tick's camera
             * update sees the new size and eases to it. Updating with time -1 here marked the scale
             * as changed, so every resize event snapped the camera onto its half-tile-rounded
             * target and the room jittered from side to side while the window was dragged.
             */
            room.canvas.initialize(width, height);
            cinematic.resize();
        };

        renderer.on('resize', resizeCanvas);

        // The room itself is advanced by the engine's HIGH-priority tick; this NORMAL-priority
        // one only does the presentation that follows it (camera, cursor, DOM blit).
        const tick = (ticker: Ticker) => {
            if (!room || !canvas || !container) return;

            const mouseData = mouseDataRef.current;
            const time = GetTickerFrameTime(ticker);

            // The camera moves what the cinematic camera's shake lies over; while that has the room, it does not move.
            if (!mouseData.isDragged && !room.isCinematicCameraControlled) {
                const { temporaryOffsetX, temporaryOffsetY } = canvas;

                canvas.setTemporaryOffset(0, 0);
                updateCameraRef.current(time);
                canvas.setTemporaryOffset(temporaryOffsetX, temporaryOffsetY);
            }

            if (hasAndResetCursorUpdate()) container.cursor = hasCursorOwners() ? 'pointer' : 'auto';

            /*
             * Everything that sits over the room - the name and menu bubbles, friend requests, quiz
             * thumbs - repositions itself off this, once the camera and any drag have moved the
             * canvas for the frame. The time is the frame delta, which is what their fades count in.
             */
            room.dispatchEvent(new RoomRenderedEvent(room.roomId, ticker.deltaTime));
        };

        GetTicker().add(tick);

        // `RoomEngine.unk_dffc59`: a drag under way ends where the room is.
        const dropDrag = () => {
            mouseDataRef.current.isDragged = false;
            mouseDataRef.current.wasDragged = false;
        };

        room.eventDispatcher.addEventListener(RoomEngineEvent.CINEMATIC_CAMERA_CONTROL, dropDrag);

        let didMouseMove = false;
        let isMouseDown = false;
        // Build 116's drag to turn, for this room: the press held on the own avatar, and whether it turned it.
        const avatarTurn: AvatarTurnState = { tracker: undefined, turned: false };
        // Flash's room double click is the native `doubleClick` (`RoomSpriteCanvas` listens for it): the second click
        // within the OS's double-click time and distance, counted by the OS when the presses happen. A mouse press's
        // own `detail` is that count; a press with none (a finger) is timed by its input stamps against the default.
        let pressStamp = -1;
        let nativePress: { detail: number; timeStamp: number } | null = null;
        let lastTapStamp = -Infinity;
        let tapCount = 0;
        const canvasElement = GetRenderer().canvas;
        // When the input happened (a normalized touch has no stamp of its own: when it is handled).
        const inputStamp = (event: FederatedPointerEvent) => ((event.nativeEvent instanceof Event) ? event.nativeEvent.timeStamp : event.timeStamp);
        const handleNativeMouseDown = (event: MouseEvent) => {
            nativePress = { detail: event.detail, timeStamp: event.timeStamp };
        };
        const clickCountOf = (event: FederatedPointerEvent) => {
            if ((event.pointerType === 'mouse') && nativePress && (nativePress.timeStamp >= pressStamp) && (nativePress.detail > 0)) return nativePress.detail;

            const stamp = inputStamp(event);

            tapCount = ((stamp - lastTapStamp) <= DOUBLE_CLICK_MS) ? (tapCount + 1) : 1;
            lastTapStamp = stamp;

            return tapCount;
        };

        canvasElement.addEventListener('mousedown', handleNativeMouseDown, true);

        /*
         * The room only hears moves over itself, so a drag that crosses the toolbar, the chat bar or
         * a window - most of a phone's screen - would stall there, and a finger lifted over one would
         * never end it. While a press that began on the room is held, moves and the release anywhere
         * else still drag the room; they are not room mouse events otherwise (no tile hover under a
         * window). Pixi hands `globalpointermove` listeners an event whose type is still
         * `pointermove`, so each listener says which it is rather than the event.
         */
        const dragElsewhere = (event: FederatedPointerEvent, type: string) => {
            if (!isMouseDown || !event.isPrimary) return;

            if (type === MouseEventType.MOUSE_MOVE) didMouseMove = true;
            else isMouseDown = false;

            const { x, y } = roomPointerPoint(event.global);

            handleRoomDragging(x, y, type, event.altKey, event.ctrlKey || event.metaKey, event.shiftKey);

            mouseDataRef.current.mouseXY = { x, y };
        };

        // Over the room, its own `pointermove` already moved it.
        const handleGlobalPointerMove = (event: FederatedPointerEvent) => {
            if (event.target !== container) dragElsewhere(event, MouseEventType.MOUSE_MOVE);
        };

        // `canvasMouseHandler`'s `WME_UP_OUTSIDE`: a turn is let go of off the room, so it is not sent.
        const handlePointerUpOutside = (event: FederatedPointerEvent) => {
            if (event.isPrimary) cancelAvatarTurn(avatarTurn);

            dragElsewhere(event, MouseEventType.MOUSE_UP);
        };

        /*
         * `canvasMouseHandler`'s `WME_OUT`, which goes on only while a press on the own avatar is held:
         * the pointer leaving the room ends the turn unsent, and the room hears it as the release.
         */
        const handlePointerLeave = (event: FederatedPointerEvent) => {
            if (!event.isPrimary || !avatarTurn.tracker) return;

            const { x, y } = roomPointerPoint(event.global);

            cancelAvatarTurn(avatarTurn);
            dispatchMouseEvent(x, y, MouseEventType.MOUSE_UP, event.altKey, event.ctrlKey || event.metaKey, event.shiftKey, isMouseDown);
        };

        /*
         * Build 145's `RoomDesktop.mouseWheelHandler`, on the room view's `WME_WHEEL` - the wheel over a
         * window above the room is that window's. With no key held it turns the floor item being placed
         * or moved, forward for a wheel turned away from the user; with Ctrl alone it zooms the room a
         * step about the pointer, in for a wheel turned away. A touchpad's small steps zoom at most once
         * per `ZOOM_SCROLL_COOLDOWN_MS` (`shouldProcessZoomScroll`). Build 145 zooms nothing in a game
         * session, which only SnowWar opens and which is not ported. The browser's own Ctrl+wheel page
         * zoom is held back by `PixiApplicationRoot`, as `main.js`'s canvas listener holds it back.
         */
        let lastZoomScrollMillis = 0;

        const handleWheel = (event: FederatedWheelEvent) => {
            const delta = getFlashWheelDelta(event.nativeEvent as WheelEvent);
            const { ctrlKey, altKey, shiftKey } = event;

            if (delta === 0) return;

            // `shouldRotateActiveFurnitureWithScroll`; `rotateActiveObjectPreview` checks the selection itself.
            if (!ctrlKey && !altKey && !shiftKey) {
                rotatePreviewRef.current(delta > 0);

                return;
            }

            if (!ctrlKey || altKey || shiftKey) return;

            const now = getTimer();

            if ((Math.abs(delta) < ZOOM_SCROLL_BYPASS_DELTA) && (lastZoomScrollMillis > 0) && ((now - lastZoomScrollMillis) <= ZOOM_SCROLL_COOLDOWN_MS)) return;

            const current = getCurrentRoomCanvasZoomScale();
            const next = getNextZoomScale(current, (delta < 0) ? -1 : 1);

            if (!isOtherZoomScale(current, next)) return;

            // The room's canvas sits at the stage's origin: the pointer's stage point is its canvas point.
            animateRoomCanvasScale(next, roomPointerPoint(event.global));

            lastZoomScrollMillis = now;
        };

        // Build 135's `RoomDesktop._ownRoomEngine3` on the stage's `MOUSE_LEAVE` and `pointerCancel`: a chooser row's highlight goes.
        const handleStageLeave = () => clearChooserHighlight();

        // Pixi does not pass the browser's `pointercancel` on: a touch the browser takes over ends the drag here.
        const handlePointerCancel = (event: PointerEvent) => {
            if (!isMouseDown || !event.isPrimary) return;

            isMouseDown = false;

            const { x, y } = roomPointerPoint({ x: ClientToStage(event.clientX), y: ClientToStage(event.clientY) });

            cancelAvatarTurn(avatarTurn);
            handleRoomDragging(x, y, MouseEventType.MOUSE_UP, false, false, false);
        };

        /*
         * A finger lifted while placing drops the object where it was lifted. Done on the next frame,
         * after the engine's tick: the room takes one move per frame (`RoomSpriteCanvas.handleMouseEvent`,
         * and the handler's per-frame event ids), so the finger's last moves may not have reached the
         * ghost yet - a fresh move puts it under the finger, and the click then drops it there.
         */
        const dropWhereLifted = (x: number, y: number) => {
            GetTicker().addOnce(() => {
                const selected = getRoomObjectBeingPlaced();

                if (!selected) return;

                dispatchMouseEvent(x, y, MouseEventType.MOUSE_MOVE, false, false, false, false);

                touchPlacementDrop.objectId = selected.objectId;
                touchPlacementDrop.category = selected.category;

                try {
                    dispatchMouseEvent(x, y, MouseEventType.MOUSE_CLICK, false, false, false, false);
                } finally {
                    touchPlacementDrop.category = -1;
                }
            });
        };

        /** `isTouchPlacing`: the press puts the ghost under the finger, a drag moves it, lifting drops it. */
        const handleTouchPlacing = (event: FederatedPointerEvent) => {
            const { x, y } = roomPointerPoint(event.global);

            switch (event.type) {
                case 'pointerdown':
                    isMouseDown = true;
                    didMouseMove = false;
                    dispatchMouseEvent(x, y, MouseEventType.MOUSE_MOVE, false, false, false, false);
                    touchPlacingRef.current = true;
                    dispatchMouseEvent(x, y, MouseEventType.MOUSE_DOWN, false, false, false, true);
                    touchPlacingRef.current = false;
                    return true;
                case 'pointerup': {
                    // A press that began off the room - dragged out of the inventory - ends with no
                    // tap on the room, so its release is the drop; one that began here is dropped by its tap.
                    const pressedHere = isMouseDown;

                    isMouseDown = false;
                    dispatchMouseEvent(x, y, MouseEventType.MOUSE_UP, false, false, false, false);

                    if (!pressedHere) dropWhereLifted(x, y);

                    return true;
                }
                case 'tap':
                    dropWhereLifted(x, y);
                    return true;
                default:
                    return false;
            }
        };

        const handlePointerEvent = (event: FederatedPointerEvent) => {
            // A second finger is not a second mouse: its moves, measured from the first finger's
            // position, threw the room about, and its release ended the first finger's drag.
            if (!room || !event.isPrimary) return;

            // `canvasMouseHandler`: any press on the room hides the transient selectors, the furni area menu among them.
            if (event.type === 'pointerdown') closeFurniAreaMenu();

            if (isTouchPlacing(event) && handleTouchPlacing(event)) return;

            let eventType = roomCanvasPointerType(event);

            if ((eventType === 'click') && ((clickCountOf(event) % 2) === 0) && !didMouseMove) eventType = MouseEventType.DOUBLE_CLICK;

            switch (eventType) {
                case 'click':
                    eventType = MouseEventType.MOUSE_CLICK;
                    break;
                case MouseEventType.DOUBLE_CLICK:
                    break;
                case 'pointermove':
                    eventType = MouseEventType.MOUSE_MOVE;
                    didMouseMove = true;
                    break;
                case 'pointerdown':
                    eventType = MouseEventType.MOUSE_DOWN;
                    pressStamp = inputStamp(event);
                    didMouseMove = false;
                    isMouseDown = true;
                    break;
                case 'pointerup':
                    eventType = MouseEventType.MOUSE_UP;
                    isMouseDown = false;
                    break;
                case 'rightclick':
                    eventType = MouseEventType.RIGHT_CLICK;
                    break;
                default:
                    return;
            }

            const { x, y } = roomPointerPoint(event.global);
            const ctrlKey = event.ctrlKey || event.metaKey;

            // `canvasMouseHandler` and `unk_5d91aa`: what the drag to turn and the furni area menu take before the room.
            switch (eventType) {
                case MouseEventType.MOUSE_DOWN:
                    // Flash's `WME_DOWN` is the main button's; another button's press turns nothing.
                    if (event.button === 0) pressAvatarTurn(avatarTurn, x, y, event.altKey, ctrlKey, event.shiftKey);
                    break;
                case MouseEventType.MOUSE_MOVE:
                    if (moveAvatarTurn(avatarTurn, x, y, isMouseDown)) return;
                    break;
                case MouseEventType.MOUSE_UP:
                    releaseAvatarTurn(sendRef.current, avatarTurn);
                    break;
                case MouseEventType.MOUSE_CLICK:
                case MouseEventType.DOUBLE_CLICK:
                    // The release of a turn is not also a click: it would walk the avatar, or open its menu.
                    if (avatarTurn.turned) return;

                    cancelAvatarTurn(avatarTurn);
                    break;
                case MouseEventType.RIGHT_CLICK:
                    // Build 116 hands the room no right click. One that opens no menu goes on as before,
                    // for the client modules a right click on the room's empty space is offered to.
                    if (openFurniAreaMenu(x, y)) return;
                    break;
            }

            dispatchMouseEvent(
                x,
                y,
                eventType,
                event.altKey,
                ctrlKey,
                event.shiftKey,
                isMouseDown,
            );
        };

        container.on('click', handlePointerEvent);
        container.on('tap', handlePointerEvent);
        container.on('pointermove', handlePointerEvent);
        container.on('pointerdown', handlePointerEvent);
        container.on('pointerup', handlePointerEvent);
        container.on('rightclick', handlePointerEvent);
        container.on('globalpointermove', handleGlobalPointerMove);
        container.on('pointerupoutside', handlePointerUpOutside);
        container.on('pointerleave', handlePointerLeave);
        container.on('wheel', handleWheel);
        window.addEventListener('pointercancel', handlePointerCancel);
        canvasElement.addEventListener('pointerleave', handleStageLeave);
        window.addEventListener('pointercancel', handleStageLeave);

        return () => {
            container.off('globalpointermove', handleGlobalPointerMove);
            container.off('pointerupoutside', handlePointerUpOutside);
            container.off('pointerleave', handlePointerLeave);
            container.off('wheel', handleWheel);
            window.removeEventListener('pointercancel', handlePointerCancel);
            canvasElement.removeEventListener('pointerleave', handleStageLeave);
            window.removeEventListener('pointercancel', handleStageLeave);
            canvasElement.removeEventListener('mousedown', handleNativeMouseDown, true);
            GetRenderer().off('resize', resizeCanvas);
            GetTicker().remove(tick);
            room.eventDispatcher.removeEventListener(RoomEngineEvent.CINEMATIC_CAMERA_CONTROL, dropDrag);
            cinematic.detach();

            container.off('click', handlePointerEvent);
            container.off('tap', handlePointerEvent);
            container.off('pointermove', handlePointerEvent);
            container.off('pointerdown', handlePointerEvent);
            container.off('pointerup', handlePointerEvent);
            container.off('rightclick', handlePointerEvent);
        };
    }, [ room ]);

    return null;
};
