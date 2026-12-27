/**
 * Dragging a catalogue offer into the room and buying it where it lands (the object mover half of
 * `HabboCatalog`).
 *
 * A widget starts a drag with `requestSelectedItemToMover`. The catalogue window hides, and the
 * room's placement (`useRoomObjectPlace`) moves the ghost and on the click dispatches `REOE_PLACED`
 * without sending anything. `useCatalogPurchaseFlow` hands that event here:
 * - in the normal catalogue the object stays in the room half transparent while its purchase
 *   confirmation is open, and the bought item is placed exactly there once it reaches the inventory;
 * - in the Builders Club the placement is the purchase.
 *
 * Two Flash quirks are kept. The floor object put back for the confirmation gets the placed event's
 * 0-7 direction index as its direction, where a wall item gets `direction * 45` degrees.
 * `itemAddedToInventory` compares the placed object's room category (10 or 20) with the inventory's
 * wallpaper, floor and landscape categories (2, 3, 4), which never match, so every dropped item,
 * wallpaper too, is placed with `PlaceObjectMessageComposer`.
 *
 * Not ported: `recalibrateMovements` for the Builders Club's repeated drop, so the next ghost starts
 * at its default direction.
 */
import { CatalogPricingModelEnum, CatalogTypeEnum, FurnitureTypeEnum, IObjectData, IPurchasableOffer, ISelectedRoomObjectData, LegacyDataType, RoomControllerLevelEnum, RoomEngineObjectEvent, RoomEngineObjectPlacedEvent, RoomEngineObjectPlacedOnUserEvent, RoomObjectCategoryEnum, RoomObjectOperationType, RoomObjectPlacementSource, RoomObjectVariableEnum, Vector3d } from '@nitrodevco/nitro-api';
import { BuildersClubPlaceRoomItemComposer, BuildersClubPlaceWallItemComposer, PlaceObjectComposer } from '@nitrodevco/nitro-packets';
import { SelectedRoomObjectData } from '@nitrodevco/nitro-renderer';
import { StoreApi } from 'zustand';

import { CATALOG_SEARCH_PAGE_ID, CatalogStore, CatalogWidgetEventEnum, getCatalogWindowName } from '#base/context/catalog';
import { CatalogPlacedObjectPurchaseData, catalogPurchaseStore, ICatalogDragAndDropReceiver } from '#base/context/catalog-purchase';
import { Send } from '#base/context/communication';
import { getRoom, getRoomPatterns, roomStore } from '#base/context/room';
import { configBoolean, systemStore } from '#base/context/system';
import { createRecolorableStuffData, getOfferProduct, RECOLORABLE_FURNITURE_LAYOUT, setObjectAlphaMultiplier } from '#base/utils';

import { BUILDER_FURNI_PLACEABLE_STATUS_OKAY, getBuilderFurniPlaceableStatusForOffer } from './catalogBuildersClubCommands';

type CatalogStoreApi = StoreApi<CatalogStore>;

/** These change a room plane instead of being an object in the room. */
const ROOM_PLANE_CLASSES = [ 'floor', 'wallpaper', 'landscape' ];

/** Shows or hides the catalogue a drag started from, marked as the mover's own change. */
const setCatalogWindowVisible = (store: CatalogStoreApi, visible: boolean) => {
    const { visibleWindows, showWindow, hideWindow } = systemStore.getState();
    const windowName = getCatalogWindowName(store.getState().catalogType);

    if (!!visibleWindows[windowName] === visible) return;

    catalogPurchaseStore.getState().setWindowToggledByMover(true);

    if (visible) showWindow(windowName);
    else hideWindow(windowName);
};

/**
 * The object to place becomes the selected object in `OBJECT_PLACE` at (-100, -100), its overlay
 * icon hidden until the pointer leaves the room. Not in a public room. Inventory placements also
 * pass the item's stuff data, and a monster plant from the pets page its growth stage's posture.
 */
export const initializeRoomObjectInsert = (source: string, objectId: number, category: RoomObjectCategoryEnum, typeId: number, instanceData: string | undefined, stuffData?: IObjectData, posture?: string): boolean => {
    const room = getRoom();

    if (!room || (room.getRoomValue<number>(RoomObjectVariableEnum.RoomIsPublic) ?? 0) !== 0) return false;

    const { setSelectedObject, setObjectPlacementSource } = roomStore.getState();

    cancelRoomObjectInsert();
    setObjectPlacementSource(source);
    setSelectedObject(new SelectedRoomObjectData(objectId, category, RoomObjectOperationType.OBJECT_PLACE, new Vector3d(-100, -100), new Vector3d(0), typeId, instanceData, stuffData, -1, -1, posture));

    void (async () => {
        await room.setRoomOverlayIconSprite(typeId, category, false, instanceData ?? '');

        room.setRoomOverlayIconSpriteVisibility(false);
    })();

    return true;
};

/** Whatever is being placed or moved goes back, and nothing is selected for an operation. */
export const cancelRoomObjectInsert = () => resetSelectedRoomObject(roomStore.getState().selectedObject);

/**
 * A moved object goes back where it was at full alpha (one moved straight to a spot,
 * `OBJECT_MOVE_TO`, stays) and a placed ghost is removed.
 */
export const resetSelectedRoomObject = (selectedObject: ISelectedRoomObjectData | undefined) => {
    const room = getRoom();

    if (!room || !selectedObject) return;

    room.removeRoomOverlayIconSprite();

    if ((selectedObject.operation === RoomObjectOperationType.OBJECT_MOVE) || (selectedObject.operation === RoomObjectOperationType.OBJECT_MOVE_TO)) {
        const roomObject = room.getRoomObject(selectedObject.objectId, selectedObject.category);

        if (roomObject) {
            if (selectedObject.operation !== RoomObjectOperationType.OBJECT_MOVE_TO) {
                roomObject.setLocation(selectedObject.loc);
                roomObject.setDirection(selectedObject.dir);
            }

            setObjectAlphaMultiplier(roomObject, 1);
        }

        if (selectedObject.category === RoomObjectCategoryEnum.Wall) room.updateRoomObjectMask(selectedObject.objectId, true);
    } else if (selectedObject.operation === RoomObjectOperationType.OBJECT_PLACE) {
        switch (selectedObject.category) {
            case RoomObjectCategoryEnum.Floor:
                room.removeRoomObjectFloor(selectedObject.objectId);
                break;
            case RoomObjectCategoryEnum.Wall:
                room.removeRoomObjectWall(selectedObject.objectId);
                break;
            case RoomObjectCategoryEnum.Unit:
                room.removeRoomObject(selectedObject.objectId, RoomObjectCategoryEnum.Unit);
                break;
        }
    }

    roomStore.getState().setSelectedObject(undefined);
};

/**
 * Previews a floor, wallpaper or landscape on the room's planes, keeping the other two; `reset`
 * restores all three.
 */
const updateRoom = (type: string, pattern: string) => {
    const room = getRoom();

    if (!room) return;

    const { wallType, floorType, landscapeType } = getRoomPatterns();

    switch (type) {
        case 'floor':
            room.updateRoomPlaneType(pattern, wallType, landscapeType);
            return;
        case 'wallpaper':
            room.updateRoomPlaneType(floorType, pattern, landscapeType);
            return;
        case 'landscape':
            room.updateRoomPlaneType(floorType, wallType, pattern);
            return;
        default:
            room.updateRoomPlaneType(floorType, wallType, landscapeType);
    }
};

/**
 * Needs `catalog.drag_and_drop`, a room, a page that allows dragging, the rights to place (the
 * owner, or a group room member in the normal catalogue; the Builders Club's own placeable status)
 * and a single furni: no bundle, multi-pack, effect or club.
 */
export const isCatalogOfferDraggable = (store: CatalogStoreApi, offer: IPurchasableOffer): boolean => {
    const { catalogType, activePage } = store.getState();
    const { isRoomOwner, isGuildRoom, controllerLevel } = roomStore.getState();
    const product = getOfferProduct(offer);

    if ((!configBoolean('catalog.drag_and_drop')) || !getRoom()) return false;
    if (activePage && !activePage.allowDragging) return false;

    const mayPlace = (catalogType === CatalogTypeEnum.Normal)
        ? (isRoomOwner || (isGuildRoom && (Number(controllerLevel) >= Number(RoomControllerLevelEnum.GuildMember))))
        : ((catalogType === CatalogTypeEnum.BuildersClub) && (getBuilderFurniPlaceableStatusForOffer(store, offer) === BUILDER_FURNI_PLACEABLE_STATUS_OKAY));

    if (!mayPlace) return false;

    return (offer.pricingModel !== CatalogPricingModelEnum.Bundle) && (offer.pricingModel !== CatalogPricingModelEnum.Multi) && !!product
        && (product.productType !== FurnitureTypeEnum.Effect) && (product.productType !== FurnitureTypeEnum.HabboClub);
};

/**
 * The object id is `-offerId`, so it can never be a real object, and the catalogue hides while it is
 * placed. Flash leaves a product that is neither floor nor wall furni at category 0; Habbo's later
 * client refuses it, and so does this.
 */
export const requestSelectedItemToMover = (store: CatalogStoreApi, receiver: ICatalogDragAndDropReceiver | undefined, offer: IPurchasableOffer, repeatPlacement: boolean = false) => {
    if (!isCatalogOfferDraggable(store, offer)) return;

    const product = getOfferProduct(offer);

    if (!product) return;

    let category: RoomObjectCategoryEnum;

    switch (product.productType) {
        case FurnitureTypeEnum.Floor:
            category = RoomObjectCategoryEnum.Floor;
            break;
        case FurnitureTypeEnum.Wall:
            category = RoomObjectCategoryEnum.Wall;
            break;
        default:
            return;
    }

    // A recolorable page's offer is shown in the colour it is placed with.
    const stuffData = (offer.page?.layoutCode === RECOLORABLE_FURNITURE_LAYOUT) ? createRecolorableStuffData(product.extraParam) : undefined;

    if (!initializeRoomObjectInsert(RoomObjectPlacementSource.CATALOG, -offer.offerId, category, product.classId, product.extraParam || undefined, stuffData)) return;

    const { setOfferInFurniPlacing, setIsObjectMoverRequested, setCatalogStore } = catalogPurchaseStore.getState();

    setOfferInFurniPlacing(offer, receiver, repeatPlacement);
    setCatalogStore(store);
    setCatalogWindowVisible(store, false);
    setIsObjectMoverRequested(true);
};

/**
 * The drag is over. Unless `showWindow` is false the catalogue comes back and its page hears that
 * the room may have changed.
 */
export const resetObjectMover = (showWindow: boolean = true) => {
    const { isObjectMoverRequested, catalogStore, setIsObjectMoverRequested, setCallbackReceiver } = catalogPurchaseStore.getState();

    if (showWindow && isObjectMoverRequested && catalogStore) {
        setCatalogWindowVisible(catalogStore, true);

        catalogStore.getState().activePage?.dispatchWidgetEvent({ type: CatalogWidgetEventEnum.ROOM_CHANGED });
    }

    setIsObjectMoverRequested(false);
    setCallbackReceiver(undefined);
};

/**
 * Removes the preview put in the room for a purchase (or restores the room's planes) and, unless
 * `keepMover`, resets the mover.
 */
export const resetPlacedOfferData = (keepMover: boolean = false) => {
    if (!keepMover) resetObjectMover();

    const { placedObjectPurchaseData: placed, setPlacedObjectPurchaseData } = catalogPurchaseStore.getState();

    if (!placed) return;

    const room = getRoom();

    if (room && (room.roomId === placed.roomId)) {
        if (placed.category === RoomObjectCategoryEnum.Floor) {
            room.removeRoomObjectFloor(placed.objectId);
        } else if (placed.category === RoomObjectCategoryEnum.Wall) {
            if (ROOM_PLANE_CLASSES.includes(placed.furniClassName)) updateRoom('reset', '');
            else room.removeRoomObjectWall(placed.objectId);
        } else {
            room.removeRoomObject(placed.objectId, placed.category);
        }
    }

    setPlacedObjectPurchaseData(undefined);
};

/** A purchase of another offer drops the placed one. */
export const syncPlacedOfferWithPurchase = (offer: IPurchasableOffer) => {
    const { placedObjectPurchaseData } = catalogPurchaseStore.getState();

    if (placedObjectPurchaseData && (placedObjectPurchaseData.offerId !== offer.offerId)) resetPlacedOfferData();
};

export const cancelFurniInMover = () => {
    const { offerInFurniPlacing, setOfferInFurniPlacing, setIsObjectMoverRequested, callbackReceiver, repeatPlacement } = catalogPurchaseStore.getState();

    if (!offerInFurniPlacing) return;

    cancelRoomObjectInsert();
    setIsObjectMoverRequested(false);
    setOfferInFurniPlacing(undefined, callbackReceiver, repeatPlacement);
};

/**
 * Cancels an offer still being placed when the user opens or closes the catalogue. The mover's own
 * hiding and showing are not a toggle; returns whether this change was one.
 */
export const cancelMoverOnCatalogToggle = (): boolean => {
    const { windowToggledByMover, setWindowToggledByMover } = catalogPurchaseStore.getState();

    if (windowToggledByMover) {
        setWindowToggledByMover(false);

        return false;
    }

    cancelFurniInMover();

    return true;
};

/**
 * Heard by each catalogue window, for drags started from it. Placed outside the room, the drag just
 * ends (a wallpaper counts when it is over a floor or a wall). Otherwise the place is kept and the
 * receiver told: the normal catalogue puts a half transparent copy there; the Builders Club buys by
 * placing it, then starts the next drag when repeating or toggles its catalogue.
 */
export const onObjectPlacedInRoom = (send: Send, store: CatalogStoreApi, event: RoomEngineObjectPlacedEvent) => {
    const { isObjectMoverRequested, offerInFurniPlacing: offer, callbackReceiver, catalogStore, repeatPlacement, setPlacedObjectPurchaseData } = catalogPurchaseStore.getState();

    if ((catalogStore !== store) || !isObjectMoverRequested || (event.type !== RoomEngineObjectEvent.PLACED) || (roomStore.getState().objectPlacementSource !== RoomObjectPlacementSource.CATALOG)) return;

    resetPlacedOfferData(true);

    const product = offer ? getOfferProduct(offer) : undefined;

    if (!offer || !product) {
        resetObjectMover();

        return;
    }

    const className = product.furnitureData?.className ?? '';
    const placed = ((event.category === RoomObjectCategoryEnum.Wall) && ROOM_PLANE_CLASSES.includes(className)) ? (event.placedOnFloor || event.placedOnWall) : event.placedInRoom;

    if (!placed) {
        resetObjectMover();

        return;
    }

    const placedData: CatalogPlacedObjectPurchaseData = {
        roomId: event.roomId,
        objectId: event.objectId,
        category: event.category,
        wallLocation: event.wallLocation,
        x: event.x,
        y: event.y,
        direction: event.direction,
        offerId: offer.offerId,
        productClassId: product.classId,
        extraParameter: product.extraParam,
        furniClassName: className,
    };

    setPlacedObjectPurchaseData(placedData);

    callbackReceiver?.onDragAndDropDone(true, undefined);

    const { catalogType, offersToNodes } = store.getState();

    if (catalogType === CatalogTypeEnum.BuildersClub) {
        let pageId = offer.page?.pageId ?? -1;

        // A search hit is placed for its first visible page.
        if (pageId === CATALOG_SEARCH_PAGE_ID) {
            const nodes = (offersToNodes[offer.offerId] ?? []).filter(node => node.visible);

            if (nodes.length) pageId = nodes[0].pageId;
        }

        if (event.category === RoomObjectCategoryEnum.Floor) send(new BuildersClubPlaceRoomItemComposer({ pageId, offerId: offer.offerId, extraParam: product.extraParam, x: event.x, y: event.y, direction: event.direction }));
        else if (event.category === RoomObjectCategoryEnum.Wall) send(new BuildersClubPlaceWallItemComposer({ pageId, offerId: offer.offerId, extraParam: product.extraParam, location: event.wallLocation }));

        if (repeatPlacement) {
            requestSelectedItemToMover(store, callbackReceiver, offer, true);
        } else {
            // Not a manual open.
            const { visibleWindows, showWindow, hideWindow } = systemStore.getState();
            const windowName = getCatalogWindowName(CatalogTypeEnum.BuildersClub);

            if (visibleWindows[windowName]) hideWindow(windowName);
            else showWindow(windowName, { reopenedByPlacement: true });
        }

        return;
    }

    const room = getRoom();

    // The purchase may have been refused already (a short purse clears the placement as its alert
    // opens, where Flash does so as it closes): then nothing is put back.
    if (!room || (catalogPurchaseStore.getState().placedObjectPurchaseData !== placedData)) return;

    if (event.category === RoomObjectCategoryEnum.Floor) {
        room.addFurnitureFloorByTypeId(event.objectId, product.classId, new Vector3d(event.x, event.y, event.z), new Vector3d(event.direction), 0, new LegacyDataType());
    } else if (event.category === RoomObjectCategoryEnum.Wall) {
        if (ROOM_PLANE_CLASSES.includes(className)) updateRoom(className, product.extraParam);
        else room.addFurnitureWallByTypeId(event.objectId, product.classId, new Vector3d(event.x, event.y, event.z), new Vector3d(event.direction * 45), 0, event.instanceData, 0);
    }

    room.getRoomObject(event.objectId, event.category)?.model.setValue(RoomObjectVariableEnum.FurnitureAlphaMultiplier, 0.5);
};

/**
 * The offer was dropped on an avatar: the receiver hears whose, and the drag ends without the
 * catalogue coming back.
 */
export const onObjectPlacedOnUser = (store: CatalogStoreApi, event: RoomEngineObjectPlacedOnUserEvent) => {
    const { isObjectMoverRequested, offerInFurniPlacing, callbackReceiver, catalogStore } = catalogPurchaseStore.getState();

    if ((catalogStore !== store) || !isObjectMoverRequested || (event.type !== RoomEngineObjectEvent.PLACED_ON_USER)) return;

    resetPlacedOfferData(true);

    if (!offerInFurniPlacing) {
        resetObjectMover();

        return;
    }

    const userName = roomStore.getState().usersByRoomObjectId[event.objectId]?.name;

    callbackReceiver?.onDragAndDropDone(true, userName);
    resetObjectMover(false);
    cancelFurniInMover();
};

/**
 * The item bought for a drop has arrived: it is placed where the offer was put down, if that room is
 * still on show.
 */
export const itemAddedToInventory = (send: Send, typeId: number, itemId: number) => {
    const { placedObjectPurchaseData: placed } = catalogPurchaseStore.getState();
    const room = getRoom();

    if (!placed || (placed.productClassId !== typeId) || !room || (room.roomId !== placed.roomId)) return;

    send(new PlaceObjectComposer({ itemId, category: placed.category, wallLocation: placed.wallLocation, x: placed.x, y: placed.y, rotation: placed.direction }));

    resetPlacedOfferData();
};
