/**
 * The room camera - Flash's `RoomEngine.updateRoomCamera`: follows your own avatar, or whatever
 * the store names as the target, with the same easing, pauses following when the user has
 * dragged the room, and keeps the room inside the canvas. With nothing to follow - before your
 * avatar arrives, or as a spectator - it rests on the room's camera init position, which is where
 * `RoomDesktop.initCameraLocation` pointed it. The easing speed defaults to the AS3 value and can
 * be tuned through the Nitro `camera.move.speed` config value.
 * Flash's `RoomEngine.useOffsetScrolling` is hard-coded true in the reference revision; its
 * alternative geometry-scrolling branches are unreachable. A forced canvas flip
 * (`RoomZoomEvent.isFlipForced`) turns the canvas over and stops the camera until it is upright.
 *
 * The camera's location is the canvas offset as it would be at scale 1
 * (`normalizeScreenOffsetForScale`): every change of scale re-reads it from the canvas
 * (`syncRoomCameraLocationToCanvasOffset`, on `REE_ROOM_ZOOMED`), and so does the end of a drag.
 * Left raw, a room dragged while zoomed jumped sideways on the first camera update back at scale 1.
 *
 * The Me toolbar icon has it look for the target again (`RoomEngine.onToolbarClicked`), and so
 * does a room drawn wholly off the canvas: `RoomCamera.reset` only makes the next update run. That
 * update moves the camera for what any update moves it for - the target outside the active zone,
 * or the canvas or the room changing size - so a stationary avatar dragged out of view is brought
 * back and one still in view is left where it is. A room with nothing to follow is brought back
 * too once it is wholly off the canvas, and otherwise stays where it was dragged; that is the
 * port's own, as Flash runs no camera without a target object.
 */
import { IRoom, IVector3D, RoomDraggedEvent, RoomEngineEvent, RoomGeometryScaleType, RoomObjectCategoryEnum, RoomObjectVariableEnum, RoomZoomEvent, Vector3d } from '@nitrodevco/nitro-api';
import { Room } from '@nitrodevco/nitro-renderer';
import { Matrix, Point, Rectangle } from 'pixi.js';
import { useRef } from 'react';

import { takeRoomCameraStart } from '#base/commands';
import { useRoom, useRoomStore } from '#base/context/room';
import { useConfigBoolean, useConfigValue } from '#base/context/system';
import { useUserStore } from '#base/context/user';

import { useRoomEventDispatcher } from './useRoomEventDispatcher';

interface RoomCameraData {
    /** The room this camera belongs to - Flash kept one `RoomCamera` per room instance. */
    room: IRoom | undefined;
    currentLocation: IVector3D | undefined;
    targetLocation: IVector3D | undefined;
    targetObjectLocation: IVector3D | undefined;
    limitedLocation: { x: boolean; y: boolean };
    centeredLocation: { x: boolean; y: boolean };
    screenSize: { w: number; h: number };
    roomSize: { w: number; h: number };
    scale: RoomGeometryScaleType;
    moveDistance: number;
    previousMoveSpeed: number;
    maintainPreviousMoveSpeed: boolean;
    geometryUpdateId: number;
    scaleChanged: boolean;
    lastOffsetX: number;
    lastOffsetY: number;
    /** The store's `cameraResetRequests` this camera has answered. */
    resetRequests: number;
}

/**
 * `RoomEngine.normalizeScreenOffsetForScale`: a canvas offset at `scale` as the offset the canvas
 * has at scale 1. `size` is the canvas's unscaled size - the AS3 passes its scaled one and divides.
 */
const normalizeScreenOffsetForScale = (offset: number, size: number, scale: number) => {
    if ((scale === 0) || (scale === 1)) return offset;

    const half = size / 2;

    return half - ((half - offset) / scale);
};

const createCameraData = (room: IRoom | undefined, resetRequests: number = 0): RoomCameraData => ({
    room,
    currentLocation: undefined,
    targetLocation: undefined,
    targetObjectLocation: new Vector3d(),
    limitedLocation: { x: false, y: false },
    centeredLocation: { x: false, y: false },
    screenSize: { w: 0, h: 0 },
    roomSize: { w: 0, h: 0 },
    scale: RoomGeometryScaleType.ZoomedIn,
    moveDistance: 0,
    previousMoveSpeed: 0,
    maintainPreviousMoveSpeed: false,
    geometryUpdateId: -1,
    scaleChanged: false,
    lastOffsetX: 0,
    lastOffsetY: 0,
    resetRequests,
});

export const useRoomCamera = () => {
    const room = useRoom();
    const targetId = useRoomStore(x => x.targetId);
    const targetCategory = useRoomStore(x => x.targetCategory);
    const cameraFollowDisabled = useRoomStore(x => x.cameraFollowDisabled);
    // `SessionDataManager.isRoomCameraFollowDisabled` - the account's "disable room camera follow" setting.
    const followDisabledByUser = useUserStore(x => x.isRoomCameraFollowDisabled);
    const followDuration = useRoomStore(x => x.followDuration);
    const cameraResetRequests = useRoomStore(x => x.cameraResetRequests);
    // `RoomEngine.cameraFollowDuration`: `getBoolean("room.camera.follow_user") ? 1000 : 0`.
    const configuredMoveSpeedDenominator = useConfigValue<number>('camera.move.speed');
    const moveSpeedDenominator = (configuredMoveSpeedDenominator !== undefined)
        && Number.isFinite(configuredMoveSpeedDenominator)
        && (configuredMoveSpeedDenominator > 0)
        ? configuredMoveSpeedDenominator
        : 12;
    const followEnabled = useConfigBoolean('room.camera.follow_user');
    const zoomEnabled = useConfigBoolean('zoom.enabled');
    const cameraDataRef = useRef<RoomCameraData>(createCameraData(undefined));

    const setCameraTarget = (target: IVector3D) => {
        const cameraData = cameraDataRef.current;

        if (!cameraData.targetLocation) cameraData.targetLocation = new Vector3d();

        if (cameraData.targetLocation.x === target.x && cameraData.targetLocation.y === target.y && cameraData.targetLocation.z === target.z) return;

        cameraData.targetLocation.assign(target);

        const diff = Vector3d.dif(cameraData.targetLocation, cameraData.currentLocation);

        cameraData.moveDistance = diff.length;
        cameraData.maintainPreviousMoveSpeed = true;
    };

    const adjustCamera = (time: number, threshold: number) => {
        const cameraData = cameraDataRef.current;

        if (followDuration <= 0 || !cameraData.targetLocation || !cameraData.currentLocation) return;

        if (cameraData.scaleChanged) {
            cameraData.scaleChanged = false;
            cameraData.currentLocation = Vector3d.from(cameraData.targetLocation);
            cameraData.targetLocation = undefined;

            return;
        }

        const diff = Vector3d.dif(cameraData.targetLocation, cameraData.currentLocation);

        if (diff.length > cameraData.moveDistance) cameraData.moveDistance = diff.length;

        if (diff.length <= threshold) {
            cameraData.currentLocation = Vector3d.from(cameraData.targetLocation);
            cameraData.targetLocation = undefined;
            cameraData.previousMoveSpeed = 0;

            return;
        }

        const sinFactor = Math.sin((Math.PI * diff.length) / cameraData.moveDistance);
        const minSpeed = threshold * 0.5;
        const maxSpeed = cameraData.moveDistance / moveSpeedDenominator;

        let speed = minSpeed + (maxSpeed - minSpeed) * sinFactor;

        if (cameraData.maintainPreviousMoveSpeed) {
            if (speed < cameraData.previousMoveSpeed) {
                speed = Math.min(cameraData.previousMoveSpeed, diff.length);
            } else {
                cameraData.maintainPreviousMoveSpeed = false;
            }
        }

        cameraData.previousMoveSpeed = speed;

        diff.divide(diff.length);
        diff.multiply(speed);

        cameraData.currentLocation = Vector3d.sum(cameraData.currentLocation, diff);
    };

    const getCameraInitLocation = () => {
        if (!room) return undefined;

        const x = room.getRoomValue<number>(RoomObjectVariableEnum.CameraInitX);
        const y = room.getRoomValue<number>(RoomObjectVariableEnum.CameraInitY);
        const z = room.getRoomValue<number>(RoomObjectVariableEnum.CameraInitZ);

        if ((typeof x !== 'number') || (typeof y !== 'number') || (typeof z !== 'number') || isNaN(x) || isNaN(y) || isNaN(z)) return undefined;

        return new Vector3d(x, y, z);
    };

    const updateRoomCamera = (time: number) => {
        const canvas = room?.canvas;

        // RoomEngine.updateRoomCamera: no canvas, a scaled canvas or a flipped one is not followed.
        if (!room || !canvas || canvas.scale !== 1 || canvas.isFlipped) return;

        // Whether this call starts the camera of a room drawn before it was entered: no snap.
        let resumed = false;

        // A new room starts with a new camera: where the last room was scrolled to says nothing
        // about this one, and its location has to be initialized on this room's geometry.
        if (cameraDataRef.current.room !== room) {
            cameraDataRef.current = createCameraData(room, cameraResetRequests);

            /*
             * Not Flash's: a room the session entered while a client module drew it beside the last
             * one (`commands/room/secondaryRooms.ts`) keeps its geometry, and its camera starts where it
             * was drawn and eases on from there rather than snapping to the room's centre.
             */
            const start = takeRoomCameraStart(room);

            if (start) {
                cameraDataRef.current.currentLocation = new Vector3d(-start.x, -start.y);
                cameraDataRef.current.scale = canvas.geometry.scale;
                cameraDataRef.current.lastOffsetX = start.x;
                cameraDataRef.current.lastOffsetY = start.y;
                resumed = true;
            }
        }

        const cameraData = cameraDataRef.current;

        // `RoomCamera.reset`: asked to look again, the camera works out this update though nothing changed.
        if (cameraData.resetRequests !== cameraResetRequests) {
            cameraData.resetRequests = cameraResetRequests;
            cameraData.geometryUpdateId = -1;
        }

        const viewport = new Rectangle(0, 0, canvas.width, canvas.height);
        const roomBounds = room.getRoomObjectBoundingRectangle(Room.ROOM_OBJECT_ID, RoomObjectCategoryEnum.Room);

        const roomOffCanvas = !!roomBounds && (roomBounds.right < 0 || roomBounds.bottom < 0 || roomBounds.left >= viewport.width || roomBounds.top >= viewport.height);

        if (roomOffCanvas) cameraData.geometryUpdateId = -1;

        const targetObject = room.getRoomObject(targetId, targetCategory);
        const goalLocation = targetObject?.getLocation() ?? getCameraInitLocation() ?? new Vector3d();

        const needsUpdate
            = cameraData.screenSize.w !== viewport.width
                || cameraData.screenSize.h !== viewport.height
                || cameraData.scale !== canvas.geometry.scale
                || cameraData.geometryUpdateId !== canvas.geometry.updateId
                || !Vector3d.isEqual(goalLocation, cameraData.targetObjectLocation)
                || (cameraData.targetLocation !== undefined && cameraData.currentLocation !== undefined);

        if (!needsUpdate) {
            cameraData.limitedLocation = { x: false, y: false };
            cameraData.centeredLocation = { x: false, y: false };

            return;
        }

        if ((time === -1) && !resumed) cameraDataRef.current.scaleChanged = true;

        // RoomCamera.targetObjectLoc copies coordinates; room-object locations mutate in place.
        cameraData.targetObjectLocation = Vector3d.from(goalLocation);

        let targetZ = Math.floor(goalLocation.z) + 1;

        const finalLocation = new Vector3d();

        finalLocation.assign(goalLocation);
        finalLocation.x = Math.round(finalLocation.x);
        finalLocation.y = Math.round(finalLocation.y);

        const minX = room.getRoomValue<number>(RoomObjectVariableEnum.RoomMinX) - 0.5;
        const maxX = room.getRoomValue<number>(RoomObjectVariableEnum.RoomMaxX) + 0.5;
        const minY = room.getRoomValue<number>(RoomObjectVariableEnum.RoomMinY) - 0.5;
        const maxY = room.getRoomValue<number>(RoomObjectVariableEnum.RoomMaxY) + 0.5;

        const centerX = Math.round((minX + maxX) / 2);
        const centerY = Math.round((minY + maxY) / 2);

        let offset = new Point(finalLocation.x - centerX, finalLocation.y - centerY);

        const scaleX = canvas.geometry.scale / Math.sqrt(2);
        const scaleY = scaleX / 2;
        const rotMatrix = new Matrix();

        rotMatrix.rotate((-(canvas.geometry.direction.x + 90) / 180) * Math.PI);

        offset = rotMatrix.apply(offset);
        offset.y = offset.y * (scaleY / scaleX);

        const halfViewRangeX = viewport.width / 2 / scaleX - 1;
        const halfViewRangeY = viewport.height / 2 / scaleY - 1;
        const centerScreen = canvas.geometry.getScreenPoint(new Vector3d(centerX, centerY, 2));

        if (!centerScreen) return;

        centerScreen.x += Math.round(viewport.width / 2);
        centerScreen.y += Math.round(viewport.height / 2);

        if (!roomBounds) {
            canvas.geometry.adjustLocation(new Vector3d(0, 0), 25);

            return;
        }

        roomBounds.x -= canvas.screenOffsetX;
        roomBounds.y -= canvas.screenOffsetY;

        if (roomBounds.width <= 1 || roomBounds.height <= 1) {
            canvas.geometry.adjustLocation(new Vector3d(-30, -30), 25);

            return;
        }

        const boundsMinX = (roomBounds.left - centerScreen.x - canvas.geometry.scale * 0.25) / scaleX;
        const boundsMaxX = (roomBounds.right - centerScreen.x + canvas.geometry.scale * 0.25) / scaleX;
        const boundsMinY = (roomBounds.top - centerScreen.y - canvas.geometry.scale * 0.5) / scaleY;
        const boundsMaxY = (roomBounds.bottom - centerScreen.y + canvas.geometry.scale * 0.5) / scaleY;

        let clampedX = false;
        let clampedY = false;
        let fitsHorizontally = false;
        let fitsVertically = false;

        if (Math.round((boundsMaxX - boundsMinX) * scaleX) < viewport.width) {
            targetZ = 2;
            offset.x = (boundsMaxX + boundsMinX) / 2;
            fitsHorizontally = true;
        } else {
            if (offset.x > boundsMaxX - halfViewRangeX) {
                offset.x = boundsMaxX - halfViewRangeX;
                clampedX = true;
            }
            if (offset.x < boundsMinX + halfViewRangeX) {
                offset.x = boundsMinX + halfViewRangeX;
                clampedX = true;
            }
        }

        if (Math.round((boundsMaxY - boundsMinY) * scaleY) < viewport.height) {
            targetZ = 2;
            offset.y = (boundsMaxY + boundsMinY) / 2;
            fitsVertically = true;
        } else {
            if (offset.y > boundsMaxY - halfViewRangeY) {
                offset.y = boundsMaxY - halfViewRangeY;
                clampedY = true;
            }

            if (offset.y < boundsMinY + halfViewRangeY) {
                offset.y = boundsMinY + halfViewRangeY;
                clampedY = true;
            }

            if (clampedY) offset.y = offset.y / (scaleY / scaleX);
        }

        rotMatrix.invert();

        offset = rotMatrix.apply(offset);
        offset.x += centerX;
        offset.y += centerY;

        let marginTop = 0.35;
        let marginBottom = 0.2;
        let marginX = 0.2;

        if (marginX * viewport.width > 100) marginX = 100 / viewport.width;
        if (marginTop * viewport.height > 150) marginTop = 150 / viewport.height;
        if (marginBottom * viewport.height > 150) marginBottom = 150 / viewport.height;

        if (cameraData.limitedLocation.x && cameraData.screenSize.w === viewport.width && cameraData.screenSize.h === viewport.height) marginX = 0;

        if (cameraData.limitedLocation.y && cameraData.screenSize.w === viewport.width && cameraData.screenSize.h === viewport.height) {
            marginTop = 0;
            marginBottom = 0;
        }

        viewport.width = Math.max(viewport.width * (1 - marginX * 2), 10);
        viewport.height = Math.max(viewport.height * (1 - (marginTop + marginBottom)), 10);
        viewport.x = -viewport.width / 2;
        viewport.y = (marginTop + marginBottom > 0)
            ? -(viewport.height * (marginBottom / (marginTop + marginBottom)))
            : -viewport.height / 2;

        const targetScreen = canvas.geometry.getScreenPoint(finalLocation);

        if (!targetScreen) return;

        targetScreen.x += canvas.screenOffsetX;
        targetScreen.y += canvas.screenOffsetY;

        finalLocation.z = targetZ;
        finalLocation.x = Math.round(offset.x * 2) / 2;
        finalLocation.y = Math.round(offset.y * 2) / 2;

        if (cameraData.currentLocation === undefined) {
            canvas.geometry.setLocation(finalLocation);
            cameraData.currentLocation = new Vector3d(0, 0, 0);
        }

        const finalScreen = canvas.geometry.getScreenPoint(finalLocation);
        const currentPosition = new Vector3d(finalScreen?.x ?? 0, finalScreen?.y ?? 0);

        const outOfActiveZoneX = targetObject !== undefined && (targetScreen.x < viewport.left || targetScreen.x > viewport.right) && !cameraData.centeredLocation.x;
        const outOfActiveZoneY = targetObject !== undefined && (targetScreen.y < viewport.top || targetScreen.y > viewport.bottom) && !cameraData.centeredLocation.y;
        // RoomEngine.updateRoomCamera compares the canvas dimensions, before tracking margins.
        const horizontalFitChanged = fitsHorizontally && !cameraData.centeredLocation.x && cameraData.screenSize.w !== canvas.width;
        const verticalFitChanged = fitsVertically && !cameraData.centeredLocation.y && cameraData.screenSize.h !== canvas.height;
        const roomSizeChanged = cameraData.roomSize.w !== roomBounds.width || cameraData.roomSize.h !== roomBounds.height;
        const activeZoneChanged = cameraData.screenSize.w !== canvas.width || cameraData.screenSize.h !== canvas.height;

        /*
         * Not Flash's, which runs no camera without a target object: a room with nothing to follow
         * that was dragged wholly off the canvas is brought back. One with a target comes back through
         * the active zone, as Flash's does.
         */
        const restingRoomLost = (targetObject === undefined) && roomOffCanvas;

        // A reset (`geometryUpdateId` -1) is not among these: it only made this update run.
        if (outOfActiveZoneX || outOfActiveZoneY || horizontalFitChanged || verticalFitChanged || roomSizeChanged || activeZoneChanged || restingRoomLost) {
            cameraData.limitedLocation = { x: clampedX, y: clampedY };

            setCameraTarget(currentPosition);
        } else {
            if (!clampedX) cameraData.limitedLocation = { x: false, y: cameraData.limitedLocation.y };
            if (!clampedY) cameraData.limitedLocation = { x: cameraData.limitedLocation.x, y: false };
        }

        cameraData.centeredLocation = { x: fitsHorizontally, y: fitsVertically };
        cameraData.screenSize = { w: canvas.width, h: canvas.height };
        cameraData.roomSize = { w: roomBounds.width, h: roomBounds.height };
        cameraData.geometryUpdateId = canvas.geometry.updateId;

        if (cameraData.scale !== canvas.geometry.scale) {
            cameraData.scaleChanged = true;
            cameraData.scale = canvas.geometry.scale;
        }

        if (followEnabled && !cameraFollowDisabled && !followDisabledByUser) adjustCamera(time, 8);

        const offsetX = -(cameraData.currentLocation?.x ?? 0);
        const offsetY = -(cameraData.currentLocation?.y ?? 0);

        if (cameraData.lastOffsetX !== offsetX || cameraData.lastOffsetY !== offsetY) {
            cameraData.lastOffsetX = offsetX;
            cameraData.lastOffsetY = offsetY;

            room.setRoomInstanceRenderingCanvasOffset(new Point(offsetX, offsetY));
        }
    };

    /** `RoomCamera.resetLocation` to the canvas offset, as it is at scale 1 - `transformScale` negative for a flipped canvas. */
    const resetLocationToCanvasOffset = (transformScale: number) => {
        const canvas = room?.canvas;

        if (!canvas) return;

        // AS3 width/height already include scale; Nitro exposes the unscaled canvas size.
        cameraDataRef.current.currentLocation = new Vector3d(
            -normalizeScreenOffsetForScale(canvas.screenOffsetX - canvas.temporaryOffsetX, canvas.width, transformScale),
            -normalizeScreenOffsetForScale(canvas.screenOffsetY - canvas.temporaryOffsetY, canvas.height, transformScale),
        );
    };

    /**
     * `RoomEngine.syncRoomCameraLocationToCanvasOffset`, which `setRoomCanvasScale` runs after every
     * change of scale or flip: it skips the inverted display, then restores the unscaled camera
     * position when the next effect turns it upright again.
     */
    useRoomEventDispatcher<RoomEngineEvent>(RoomEngineEvent.ROOM_ZOOMED, (event) => {
        const canvas = room?.canvas;

        if (!room || !canvas || (event.roomId !== room.roomId) || canvas.isFlipped) return;

        resetLocationToCanvasOffset(canvas.scale);
    });

    /**
     * Forced-flip branch of Flash `RoomUI.onRoomEngineZoomEvent` / `RoomEngine.setRoomCanvasScale`.
     * Ordinary toolbar zoom remains in `useRoomZoom`; this listener only handles forced flips.
     */
    useRoomEventDispatcher<RoomZoomEvent>(RoomZoomEvent.ROOM_ZOOM, (event) => {
        const canvas = room?.canvas;

        // Build 140's `RoomUI`: nothing turns a room the cinematic camera has.
        if (!room || !canvas || event.roomId !== room.roomId || !event.isFlipForced || !zoomEnabled || room.isCinematicCameraControlled) return;

        canvas.setFlip(!canvas.isFlipped);

        // The camera follows the canvas from `REE_ROOM_ZOOMED`, above.
        room.eventDispatcher.dispatchEvent(new RoomEngineEvent(RoomEngineEvent.ROOM_ZOOMED, room.roomId));
    });

    // `RoomEngine.handleRoomDragging`, the release of a drag: the camera stays where the room was left.
    useRoomEventDispatcher<RoomDraggedEvent>(RoomDraggedEvent.ROOM_DRAGGED, () => {
        const canvas = room?.canvas;
        const cameraData = cameraDataRef.current;

        if (!canvas) return;

        if (cameraData.currentLocation === undefined || cameraData.targetLocation === undefined) cameraData.centeredLocation = { x: false, y: false };

        // `getCanvasTransformScale`.
        resetLocationToCanvasOffset(canvas.isFlipped ? -canvas.scale : canvas.scale);
    });

    return { updateRoomCamera };
};
