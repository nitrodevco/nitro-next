import { MouseEventType, RoomEngineObjectEvent, RoomObjectCategoryEnum, RoomObjectMouseEvent, RoomObjectOperationType, RoomObjectTileMouseEvent, RoomObjectUserTypeName, RoomObjectWallMouseEvent } from '@nitrodevco/nitro-api';
import { ClickCharacterComposer, ClickFurniComposer, MoveAvatarComposer } from '@nitrodevco/nitro-packets';

import { trackEventLogOncePerSession } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { roomStore, useRoom, useRoomIsPlayingGame, useRoomIsSpectating, useRoomMouseActions, useRoomPlacedObject, useRoomSelectedObjectActions, useRoomStore } from '#base/context/room';

import { useRoomCursorUpdate } from './useRoomCursorUpdate';
import { useRoomEventDispatcher } from './useRoomEventDispatcher';
import { useRoomObjectInteraction } from './useRoomObjectInteraction';
import { useRoomObjectModify } from './useRoomObjectModify';
import { useRoomObjectMove } from './useRoomObjectMove';
import { useRoomObjectPlace } from './useRoomObjectPlace';
import { useRoomObjectSelect } from './useRoomObjectSelect';

/**
 * The room's mouse events, dispatched by object category and the operation in progress -
 * Flash's `RoomObjectEventHandler.handleRoomObjectMouseEvent`: clicks that walk, select, use or
 * place, moves that drag the object being placed or moved, and the double clicks that use
 * furniture.
 */
export const useRoomEventHandler = () => {
    const room = useRoom();
    const placedObject = useRoomPlacedObject();
    const isSpectator = useRoomIsSpectating();
    const isDecorating = useRoomStore(x => x.isDecorating);
    // `getActiveRoomIsPlayingGame`, which the room's wired click settings can switch on as well.
    const isPlayingGame = useRoomIsPlayingGame();
    const { getMouseEventId, setMouseEventId, setMoveMouseEventCache } = useRoomMouseActions();
    const { setPlacedObject } = useRoomSelectedObjectActions();
    const { selectAvatar, selectObject, deselectObject } = useRoomObjectSelect();
    const { canManipulateFurniture, modifyRoomObject } = useRoomObjectModify();
    const { handleObjectMove } = useRoomObjectMove();
    const { placeObject, placeObjectOnUser, handleObjectPlace } = useRoomObjectPlace();
    const { updateCursorForEvent } = useRoomCursorUpdate();
    const { handleMoveTargetFurni } = useRoomObjectInteraction();
    const { send } = useWebSocketContext();

    const handleRoomObjectMouseEvent = (event: RoomObjectMouseEvent) => {
        if (!room) return;

        // `getSelectedObjectData` for each event: a move ended by this frame's click must not be dragged on by
        // the pointer's next move before the next render (the furni was left hidden, at alpha 0, until re-entry).
        const { selectedObject } = roomStore.getState();

        if (event instanceof RoomObjectTileMouseEvent) room.areaSelection.handleTileMouseEvent(event);

        switch (event.type) {
            case RoomObjectMouseEvent.CLICK: {
                const operation = selectedObject?.operation ?? RoomObjectOperationType.OBJECT_UNDEFINED;
                const category = room.getRoomObjectCategoryForType(event.objectType);

                let didWalk = false;
                let didMove = false;

                if (operation === RoomObjectOperationType.OBJECT_UNDEFINED) didWalk = handleMoveTargetFurni(event);

                if (!event.altKey && !event.ctrlKey && !event.shiftKey) {
                    if (category === RoomObjectCategoryEnum.Floor) {
                        send(new ClickFurniComposer({ objectId: event.objectId, param: 0 }));
                    } else if (category === RoomObjectCategoryEnum.Wall) {
                        send(new ClickFurniComposer({ objectId: -Math.abs(event.objectId), param: 0 }));
                    } else if (category === RoomObjectCategoryEnum.Unit) {
                        send(new ClickCharacterComposer({ objectId: event.objectId }));
                    }
                }

                updateCursorForEvent(event);

                switch (operation) {
                    case RoomObjectOperationType.OBJECT_MOVE: {
                        if (category === RoomObjectCategoryEnum.Room) {
                            if (selectedObject) modifyRoomObject(selectedObject.objectId, selectedObject.category, RoomObjectOperationType.OBJECT_MOVE_TO);
                        } else if (category === RoomObjectCategoryEnum.Unit) {
                            if (selectedObject && event.objectType === RoomObjectUserTypeName.MonsterPlant)
                                modifyRoomObject(selectedObject.objectId, selectedObject.category, RoomObjectOperationType.OBJECT_MOVE_TO);

                            if (event.eventId) setMouseEventId(RoomObjectCategoryEnum.Room, MouseEventType.MOUSE_CLICK, event.eventId);

                            placeObjectOnUser(event.objectId, category);
                        }

                        didMove = true;

                        if (event.objectId !== -1) selectObject(event.objectId, category);

                        break;
                    }
                    case RoomObjectOperationType.OBJECT_PLACE:
                        if (category === RoomObjectCategoryEnum.Room) {
                            placeObject(event instanceof RoomObjectTileMouseEvent, event instanceof RoomObjectWallMouseEvent);
                        } else if (category === RoomObjectCategoryEnum.Unit) {
                            switch (event.objectType) {
                                case RoomObjectUserTypeName.MonsterPlant:
                                case RoomObjectUserTypeName.RentableBot:
                                    placeObject(event instanceof RoomObjectTileMouseEvent, event instanceof RoomObjectWallMouseEvent);
                                    break;
                                default:
                                    if (event.eventId) setMouseEventId(RoomObjectCategoryEnum.Room, MouseEventType.MOUSE_CLICK, event.eventId);

                                    placeObjectOnUser(event.objectId, category);
                                    break;
                            }
                        }
                        break;
                    case RoomObjectOperationType.OBJECT_UNDEFINED:
                        if (category === RoomObjectCategoryEnum.Room) {
                            if (!didWalk && event instanceof RoomObjectTileMouseEvent) {
                                if (isDecorating || isSpectator) return;

                                // `handleClickOnTile`: the first walk of the client session, blocked or not.
                                trackEventLogOncePerSession(send, 'Tutorial', 'interaction', 'avatar.move');

                                if (!room.isMoveBlocked) send(new MoveAvatarComposer({ targetX: event.tileXAsInt, targetY: event.tileYAsInt }));
                            }
                        } else {
                            if (!room.isAreaSelectionMode || category === RoomObjectCategoryEnum.Unit) {
                                selectObject(event.objectId, category);
                            } else {
                                deselectObject();

                                room.dispatchEvent(
                                    new RoomEngineObjectEvent(RoomEngineObjectEvent.DESELECTED, room.roomId, -1, RoomObjectCategoryEnum.Minimum),
                                );
                            }

                            didMove = false;

                            if (category === RoomObjectCategoryEnum.Unit) {
                                if (event.ctrlKey && !event.altKey && !event.shiftKey && event.objectType === RoomObjectUserTypeName.RentableBot) {
                                    modifyRoomObject(event.objectId, category, RoomObjectOperationType.OBJECT_PICKUP_BOT);
                                } else if (event.ctrlKey && !event.altKey && !event.shiftKey && event.objectType === RoomObjectUserTypeName.MonsterPlant) {
                                    modifyRoomObject(event.objectId, category, RoomObjectOperationType.OBJECT_PICKUP_PET);
                                } else if (!event.ctrlKey && !event.altKey && event.shiftKey && event.objectType === RoomObjectUserTypeName.MonsterPlant) {
                                    modifyRoomObject(event.objectId, category, RoomObjectOperationType.OBJECT_ROTATE_POSITIVE);
                                }

                                didWalk = !isPlayingGame;
                                didMove = isPlayingGame;
                            } else if (category === RoomObjectCategoryEnum.Floor || category === RoomObjectCategoryEnum.Wall) {
                                if (event.altKey || event.ctrlKey || event.shiftKey) {
                                    if (!event.ctrlKey && !event.altKey && event.shiftKey && category === RoomObjectCategoryEnum.Floor) {
                                        if (canManipulateFurniture(event.objectId, category)) modifyRoomObject(event.objectId, category, RoomObjectOperationType.OBJECT_ROTATE_POSITIVE);
                                    } else if (event.ctrlKey && !event.altKey && !event.shiftKey) {
                                        modifyRoomObject(event.objectId, category, RoomObjectOperationType.OBJECT_PICKUP);
                                    }

                                    didWalk = isPlayingGame;
                                    didMove = isPlayingGame;
                                }
                            }

                            if (event.eventId) {
                                if (didWalk) setMouseEventId(RoomObjectCategoryEnum.Room, MouseEventType.MOUSE_CLICK, event.eventId);
                                if (didMove) setMouseEventId(RoomObjectCategoryEnum.Minimum, MouseEventType.MOUSE_CLICK, event.eventId);
                            }
                        }
                        break;
                }

                if (category === RoomObjectCategoryEnum.Room) {
                    if (
                        getMouseEventId(RoomObjectCategoryEnum.Minimum, MouseEventType.MOUSE_CLICK) !== event.eventId
                        && getMouseEventId(RoomObjectCategoryEnum.Unit, MouseEventType.MOUSE_CLICK) !== event.eventId
                        && !didMove
                    ) {
                        deselectObject();

                        room.dispatchEvent(
                            new RoomEngineObjectEvent(RoomEngineObjectEvent.DESELECTED, room.roomId, -1, RoomObjectCategoryEnum.Minimum),
                        );

                        selectAvatar(0, false);
                    }
                }

                return;
            }
            case RoomObjectMouseEvent.DOUBLE_CLICK:
                room.dispatchEvent(
                    new RoomEngineObjectEvent(RoomEngineObjectEvent.DOUBLE_CLICK, room.roomId, event.objectId, room.getRoomObjectCategoryForType(event.objectType)),
                );
                return;
            case RoomObjectMouseEvent.MOUSE_MOVE: {
                const operation = selectedObject?.operation ?? RoomObjectOperationType.OBJECT_UNDEFINED;
                const category = room.getRoomObjectCategoryForType(event.objectType);

                // `handleRoomObjectMouseMove`: kept for `recalibrateMovements` (`useRotateActiveObjectPreview`).
                setMoveMouseEventCache(event);
                updateCursorForEvent(event);

                if (category === RoomObjectCategoryEnum.Room) {
                    if (operation === RoomObjectOperationType.OBJECT_MOVE) handleObjectMove(event, selectedObject);
                    else if (operation === RoomObjectOperationType.OBJECT_PLACE) handleObjectPlace(event);
                }

                return;
            }
            case RoomObjectMouseEvent.MOUSE_DOWN: {
                const operation = selectedObject?.operation ?? RoomObjectOperationType.OBJECT_UNDEFINED;
                const category = room.getRoomObjectCategoryForType(event.objectType);

                if (
                    operation === RoomObjectOperationType.OBJECT_UNDEFINED
                    && (category === RoomObjectCategoryEnum.Floor || category === RoomObjectCategoryEnum.Wall || event.objectType === RoomObjectUserTypeName.MonsterPlant)
                    && ((event.altKey && !event.ctrlKey && !event.shiftKey) || (isDecorating && !(event.ctrlKey || event.shiftKey)))
                ) {
                    if (canManipulateFurniture(event.objectId, category)) modifyRoomObject(event.objectId, category, RoomObjectOperationType.OBJECT_MOVE);
                }

                return;
            }
            case RoomObjectMouseEvent.MOUSE_UP:
                return;
            case RoomObjectMouseEvent.MOUSE_ENTER:
                room.dispatchEvent(
                    new RoomEngineObjectEvent(RoomEngineObjectEvent.MOUSE_ENTER, room.roomId, event.objectId, room.getRoomObjectCategoryForType(event.objectType)),
                );
                return;
            case RoomObjectMouseEvent.MOUSE_LEAVE:
                room.dispatchEvent(
                    new RoomEngineObjectEvent(RoomEngineObjectEvent.MOUSE_LEAVE, room.roomId, event.objectId, room.getRoomObjectCategoryForType(event.objectType)),
                );
                return;
        }
    };

    useRoomEventDispatcher<RoomEngineObjectEvent>([
        RoomEngineObjectEvent.ADDED,
    ], (event) => {
        if (!placedObject) return;

        const { selectedObject } = roomStore.getState();

        // The placement ghost is added to the room too, and under the very id the placement was
        // started with (`handleObjectPlace`'s `addFurnitureFloorByTypeId`) - it is re-added every
        // time the pointer crosses to a tile it does not fit on. Selecting on that would show the
        // infostand for something nobody has placed yet, so a live placement is left alone: only
        // the object the server puts in the room afterwards is selected.
        if (selectedObject?.operation === RoomObjectOperationType.OBJECT_PLACE) return;

        // `RoomEngine.addObjectFurniture` / `addObjectWallItem`: a floor item was placed under its negative inventory id, a wall item is compared as is.
        const category = Number(event.category);
        const floor = Number(RoomObjectCategoryEnum.Floor);
        const wall = Number(RoomObjectCategoryEnum.Wall);
        const placed = (category === floor)
            ? ((Math.abs(placedObject.objectId) === event.objectId) && (Number(placedObject.category) === floor))
            : ((category === wall) && (placedObject.objectId === event.objectId) && (Number(placedObject.category) === wall));

        if (!placed) return;

        // One shot: the placement is over, and a later ghost that happens to reuse the id must not
        // match it again (nothing else cleared this, so every placement after the first selected
        // its own ghost the moment it appeared).
        setPlacedObject(undefined);

        selectObject(event.objectId, event.category);
    });

    return { handleRoomObjectMouseEvent };
};
