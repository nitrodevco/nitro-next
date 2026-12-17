import { Container, ImageLike, PointData, Rectangle, Texture } from 'pixi.js';

import { IEventDispatcher, INitroEvent } from '../events';
import { IPetCustomPart } from '../session';
import { IVector3D } from '../utils';
import { FurnitureUsagePolicyEnum, RoomGeometryScaleType, RoomThicknessType } from './enum';
import { IGetImageListener } from './IGetImageListener';
import { IRoomEventHandler } from './IRoomEventHandler';
import { IRoomGeometry } from './IRoomGeometry';
import { IRoomObjectManager } from './IRoomObjectManager';
import { IRoomRenderingCanvas } from './IRoomRenderingCanvas';
import {
    IObjectData,
    IRoomMapData,
    IRoomObject,
    IRoomObjectController,
    IVariableFxConfigUpdateData,
    IVariableFxStatusRemoveData,
    IVariableFxStatusUpdateData,
    RoomObjectCategoryEnum,
    RoomObjectUserType,
    RoomObjectVariableEnum,
} from './object';
import { FurnitureLabelData } from './object/data/FurnitureLabelData';
import { IWiredVisualizationStateEntry, WiredFurnitureHighlightData, WiredFurnitureTransparencyData } from './object/data/WiredFurnitureEffectData';
import { ILegacyWallGeometry, IRoomAreaSelectionManager, IRoomObjectHighLighter, IStackingHeightMapReader, ITileObjectMap } from './utils';

export interface IRoom {
    dispose(): void;
    getRoomCanvas(width: number, height: number, scale: RoomGeometryScaleType): IRoomRenderingCanvas;
    resizeRoomCanvas(width: number, height: number, scale: RoomGeometryScaleType): void;
    applyRoomMap(roomMap: IRoomMapData): void;
    update(time: number, update?: boolean): void;
    getRoomObjectBoundingRectangle(objectId: number, category: RoomObjectCategoryEnum): Rectangle | undefined;
    getRoomInstanceRenderingCanvasOffset(): PointData;
    /** The stacking height of a tile from the map the UI holds for this room, or -1 before it has one. */
    getTileHeight(x: number, y: number): number;
    setRoomInstanceRenderingCanvasOffset(point: PointData): boolean;
    getRoomObjectManager(category: RoomObjectCategoryEnum): IRoomObjectManager | undefined;
    getTotalObjectsForManager(category: RoomObjectCategoryEnum): number;
    getObjectInstanceId(object: IRoomObject): number;
    getRoomObject(objectId: number, category: RoomObjectCategoryEnum): IRoomObjectController | undefined;
    getRoomObjectByIndex(index: number, category: RoomObjectCategoryEnum): IRoomObject | undefined;
    getRoomObjectByInstanceId(instanceId: number): IRoomObject | undefined;
    getRoomObjectsForCategory(category: RoomObjectCategoryEnum): IRoomObject[];
    getRoomObjectCategoryForType(type: string): RoomObjectCategoryEnum;
    hasUninitializedRoomObjects(): boolean;
    removeAllRoomObjectManagers(): void;
    removeRoomObject(objectId: number, category: RoomObjectCategoryEnum): void;
    createRoomObjectAndInitalize(
        objectId: number,
        type: string,
        category: RoomObjectCategoryEnum,
    ): IRoomObject | undefined;
    objectInitialized(objectId: number, category: RoomObjectCategoryEnum): void;
    reinitializeRoomObjectsByType(type: string): void;
    createRoomObjectFloor(id: number, type: string): IRoomObject | undefined;
    createRoomObjectWall(id: number, type: string): IRoomObject | undefined;
    createRoomObjectUser(id: number, type: string): IRoomObject | undefined;
    addFurnitureFloorByTypeId(
        objectId: number,
        typeId: number,
        location: IVector3D,
        direction: IVector3D,
        state: number,
        objectData?: IObjectData,
        extra?: number,
        expires?: number,
        usagePolicy?: FurnitureUsagePolicyEnum,
        ownerId?: number,
        ownerName?: string,
        realRoomObject?: boolean,
        sizeZ?: number,
    ): boolean;
    /**
     * Builds furniture waiting in the room's queues until `startTime` is `budgetMs` old (checked
     * every four pieces), floor items first; true when the budget ran out.
     */
    createPendingFurniture(startTime: number, budgetMs: number): boolean;
    addFurnitureFloorByTypeName(
        objectId: number,
        typeName: string,
        location: IVector3D,
        direction: IVector3D,
        state: number,
        objectData?: IObjectData,
        extra?: number,
        expires?: number,
        usagePolicy?: FurnitureUsagePolicyEnum,
        ownerId?: number,
        ownerName?: string,
        realRoomObject?: boolean,
        sizeZ?: number,
        typeId?: number,
    ): boolean;
    addFurnitureWallByTypeId(
        objectId: number,
        typeId: number,
        location: IVector3D,
        direction: IVector3D,
        state: number,
        data: string,
        expires?: number,
        usagePolicy?: FurnitureUsagePolicyEnum,
        ownerId?: number,
        ownerName?: string,
        realRoomObject?: boolean,
    ): boolean;
    addRoomObjectUser(
        objectId: number,
        location: IVector3D,
        direction: IVector3D,
        headDirection: number,
        type: RoomObjectUserType,
        figure: string,
    ): boolean;
    updateRoomObjectFloor(
        objectId: number,
        location: IVector3D | undefined,
        direction: IVector3D | undefined,
        state: number,
        data?: IObjectData,
        extra?: number,
    ): boolean;
    updateFurnitureColor(objectIds: number[], red: number, green: number, blue: number): void;
    replaceFurnitureLabelsAndRegions(entries: FurnitureLabelData[]): void;
    updateFurnitureLabelsAndRegions(addedOrUpdated: FurnitureLabelData[], removedIds: number[]): void;
    updateRoomObjectWall(
        objectId: number,
        location: IVector3D | undefined,
        direction: IVector3D | undefined,
        state: number,
        data: string
    ): boolean;
    updateRoomObjectWallLocation(
        objectId: number,
        location: IVector3D | undefined
    ): boolean;
    updateRoomObjectWallState(
        objectId: number,
        state: number,
        data: string
    ): boolean;
    updateRoomObjectWallItemData(
        objectId: number,
        data: string
    ): boolean;
    updateRoomObjectFloorHeight(objectId: number, height: number): boolean;
    updateRoomObjectMask(objectId: number, add?: boolean): boolean;
    updateRoomObjectState(objectId: number, category: RoomObjectCategoryEnum): boolean;
    updateRoomObjectRoomColor(color: number, light: number, backgroundOnly: boolean, keepLights?: boolean): boolean;
    updateAreaHide(furniId: number, on: boolean, rootX: number, rootY: number, width: number, length: number, invert: boolean): boolean;
    addFloorHole(objectId: number): void;
    removeFloorHole(objectId: number): void;
    updateRoomPlaneType(floorType: string | undefined, wallType: string | undefined, landscapeType: string | undefined): boolean;
    updateRoomPlaneVisibilities(wallVisible: boolean, floorVisible?: boolean): boolean;
    updateRoomPlaneThickness(wallThickness: RoomThicknessType, floorThickness: RoomThicknessType): boolean;
    updateRoomObjectFloorExpiration(objectId: number, expires: number): boolean;
    updateRoomObjectWallExpiration(objectId: number, expires: number): boolean;
    updateRoomObjectUser(objectId: number, location: IVector3D, target?: IVector3D, canStandUp?: boolean, baseY?: number, direction?: IVector3D, headDirection?: number, animationTime?: number, skipPositionUpdate?: boolean, jumpingPower?: number): boolean;
    updateRoomObjectUserDirection(objectId: number, direction: IVector3D, headDirection: number): boolean;
    updateRoomObjectUserOwn(objectId: number): boolean;
    updateRoomObjectUserBlocked(objectId: number, isBlocked: boolean): boolean;
    updateRoomObjectUserAction(objectId: number, action: RoomObjectVariableEnum, value: number, parameter?: string): boolean;
    updateRoomObjectUserFigure(objectId: number, figure: string, gender?: string, subType?: string, isRiding?: boolean): boolean;
    updateRoomObjectUserFlatControl(objectId: number, level: string): boolean;
    updateRoomObjectUserEffect(objectId: number, effectId: number, delay?: number): boolean;
    updateRoomObjectUserGesture(objectId: number, gestureId: number): boolean;
    updateRoomObjectUserPetGesture(objectId: number, gesture: string): boolean;
    updateRoomObjectUserPosture(objectId: number, type: string, parameter?: string): boolean;
    removeRoomObjectFloor(objectId: number, byInvisibleFurniManager?: boolean): void;
    removeRoomObjectWall(objectId: number): void;
    removeRoomObjectUser(objectId: number): void;
    getRoomObjectScreenLocation(objectId: number, category: RoomObjectCategoryEnum): PointData | undefined;
    /** `getRoomObjectImage` as a texture, the caller's to destroy. */
    getRoomObjectTexture(objectId: number, category: RoomObjectCategoryEnum, direction: IVector3D, scale: RoomGeometryScaleType, listener?: IGetImageListener): Promise<Texture | undefined>;
    getRoomObjectImage(objectId: number, category: RoomObjectCategoryEnum, direction: IVector3D, scale: RoomGeometryScaleType): Promise<ImageLike | undefined>;
    getRoomObjectPetImage(typeId: number, paletteId: number, color: number, direction: IVector3D, scale: RoomGeometryScaleType, headOnly?: boolean, customParts?: IPetCustomPart[], posture?: string): Promise<ImageLike | undefined>;
    setRoomOverlayIconSprite(id: number, category: RoomObjectCategoryEnum, realRoomObject: boolean, extra?: string, posture?: string): Promise<void>;
    setRoomOverlayIconSpriteVisibility(flag: boolean): void;
    removeRoomOverlayIconSprite(): void;
    setLegacyGeometry(geometry: ILegacyWallGeometry): void;
    /** Lends the room a live view of the stacking height map, which the UI owns and keeps up to date. */
    setStackingHeightMap(map: IStackingHeightMapReader | undefined): void;
    /** A new stacking height map of this size: the tile object map starts over, empty. */
    resetTileObjectMap(width: number, height: number): void;
    /** Rebuilds the tile object map from the floor objects, after the height map or the furni changed. */
    refreshTileObjectMap(): void;
    /** The topmost floor object on each tile, or undefined before a stacking height map arrived. */
    readonly tileObjectMap: ITileObjectMap | undefined;
    getRoomValue<T>(key: RoomObjectVariableEnum): T;
    setRoomValue<T>(key: RoomObjectVariableEnum, value: T): void;
    /** A room value that is set and above zero - the wired configuration item flags. */
    isRoomVariableActive(key: RoomObjectVariableEnum): boolean;
    /** Hides (or shows again) the furni layers tagged `invisible`, for furni already here and placed later. */
    setInvisibleFurni(flag: boolean): void;
    /**
     * Flash `RoomEngine.setClickSettings`: makes the room's users and/or furni click-through, so a
     * click lands on whatever is behind them. Settings are kept per `key` (`'wired_env'` for the
     * room's wired click settings, `'object_handler'` while a furni is moved or placed) and a
     * category is click-through while any key asks for it; `false, false` clears the key.
     */
    setClickSettings(key: string, clickThroughUsers: boolean, clickThroughFurni: boolean): void;
    /** Flash `RoomEngine.setMoveBlocked`: a tile click does not walk while the area selection is dragging. */
    setMoveBlocked(flag: boolean): void;
    /**
     * Build 140's `RoomEngine.unk_dffc59`: the wired cinematic camera takes the room's camera (or gives
     * it back), with what the user may still do meanwhile - walk, zoom, click users and click furni.
     * Every change is announced with `RoomEngineEvent.CINEMATIC_CAMERA_CONTROL`.
     */
    setCinematicControl(controlled: boolean, walkingAllowed?: boolean, zoomAllowed?: boolean, usersAllowed?: boolean, furniAllowed?: boolean): void;
    /** Whether the cinematic camera has the room's camera: it neither follows nor is dragged. */
    readonly isCinematicCameraControlled: boolean;
    /** Whether the user may zoom: always, but for a cinematic camera that does not allow it. */
    readonly isManualZoomAllowed: boolean;
    getGeometry(): IRoomGeometry | undefined;
    getRoomObjectRoom(): IRoomObjectController | undefined;
    getRoomObjectCursor(): IRoomObjectController | undefined;
    getRoomObjectSelectionArrow(): IRoomObjectController | undefined;
    getRoomOverlay(): Container | undefined;
    getRoomOverlayIconSprite(): Container | undefined;
    getPetTypeId(figure: string): number;
    /** Registers/replaces Variable FX configs for this room (logic visibility rules + visualization renderer settings). */
    updateVariableFxConfigs(configs: IVariableFxConfigUpdateData[]): void;
    removeVariableFxConfigs(configIds: number[]): void;
    /** Applies Variable FX statuses to the user/furniture objects they target. */
    updateVariableFxStatuses(statuses: IVariableFxStatusUpdateData[]): void;
    removeVariableFxStatuses(statuses: IVariableFxStatusRemoveData[]): void;
    /** WIRED Set Visibility / Set Highlight on furni (a negative id is a wall item) and on users, pets and bots (room index). */
    updateWiredFurniTransparency(furniIds: number[], transparency: number, allowClickThrough: boolean, easingMode: number): void;
    updateWiredFurniHighlight(furniIds: number[], highlightType: number, strength: number, color: number, animationMode: number, easingMode: number): void;
    initializeWiredFurniVisualizationStates(transparencies: IWiredVisualizationStateEntry<WiredFurnitureTransparencyData>[], highlights: IWiredVisualizationStateEntry<WiredFurnitureHighlightData>[]): void;
    updateWiredUserTransparency(roomIndices: number[], transparency: number, allowClickThrough: boolean, easingMode: number): void;
    updateWiredUserHighlight(roomIndices: number[], highlightType: number, strength: number, color: number, animationMode: number, easingMode: number): void;
    initializeWiredUserVisualizationStates(transparencies: IWiredVisualizationStateEntry<WiredFurnitureTransparencyData>[], highlights: IWiredVisualizationStateEntry<WiredFurnitureHighlightData>[]): void;
    dispatchEvent(event: INitroEvent): void;
    readonly disposed: boolean;
    readonly roomId: number;
    readonly eventDispatcher: IEventDispatcher;
    readonly canvas: IRoomRenderingCanvas | undefined;
    readonly eventHandler: IRoomEventHandler;
    readonly objects: Map<number, IRoomObject>;
    readonly managers: Map<RoomObjectCategoryEnum, IRoomObjectManager>;
    readonly areaSelection: IRoomAreaSelectionManager;
    readonly objectHighLighter: IRoomObjectHighLighter;
    readonly clickThroughUsers: boolean;
    readonly clickThroughFurni: boolean;
    readonly isMoveBlocked: boolean;
    readonly isAreaSelectionMode: boolean;
    readonly legacyGeometry: ILegacyWallGeometry | undefined;
    readonly isInitialized: boolean;
}
