/**
 * The inventory's By Room tab: asking for the rooms and their details, and picking up everything from
 * one.
 *
 * `send` does not say whether it succeeded, so a request counts as sent. The list is marked failed
 * only when the refresh after a pick-up goes unanswered twice.
 */
import { GetGuestRoomComposer, GetGuestRoomResultMessageType, IFurniByRoomInventoryRoom, PickUpAllItemsFromRoomComposer, RequestFurniByRoomComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { FURNI_BY_ROOM_FROZEN_DOOR_MODE, inventoryStore } from '#base/context/inventory';
import { configBoolean, systemStore, translate as t } from '#base/context/system';
import { sortFurniByRoomRooms } from '#base/utils';

/** The list is asked for at most this often. */
const REQUEST_INTERVAL_MS = 20000;
/** How long a room stays selected before its details are asked for. */
const DETAILS_DELAY_MS = 300;
/** How long before an unanswered details request may be sent again. */
const DETAILS_INTERVAL_MS = 5000;
/** How long a pick-up waits for its answer before it counts as failed. */
const PICKUP_TIMEOUT_MS = 15000;

/** The refresh after a pick-up: waiting its turn, asked for, asked for a second time. */
type FurniByRoomRefresh = 'scheduled' | 'requested' | 'retried';

let nextRequestAt = Number.NEGATIVE_INFINITY;
let refresh: FurniByRoomRefresh | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let detailsTimer: ReturnType<typeof setTimeout> | undefined;
/** By room id, until the details arrive. */
const detailsAskedAt = new Map<number, number>();
let pickupTimer: ReturnType<typeof setTimeout> | undefined;
/** Set while the confirmation is up. */
let pickupConfirmId: number | undefined;

const isFurniByRoomPageShown = () => configBoolean('enable_furni_by_room_fetching') && (systemStore.getState().visibleWindows.inventory?.tab === 'furni_by_room');

const showFurniByRoomError = (message: string) => systemStore.getState().showAlert(t('generic.error_title', 'Oops!'), message);

const stopFurniByRoomRefresh = () => {
    clearTimeout(refreshTimer);
    refreshTimer = undefined;
    refresh = null;
};

/**
 * Once the interval is up, asks for the list again, or marks it failed after a second unanswered
 * request.
 */
const scheduleFurniByRoomRefresh = (send: Send) => {
    clearTimeout(refreshTimer);

    refreshTimer = setTimeout(() => {
        if (Date.now() < nextRequestAt) {
            scheduleFurniByRoomRefresh(send);
        } else if (refresh === 'retried') {
            stopFurniByRoomRefresh();
            inventoryStore.getState().setFurniByRoomFailed(true);
        } else {
            requestFurniByRoom(send);
        }
    }, Math.max(0, nextRequestAt - Date.now()));
};

/**
 * Called each time the tab shows. A refresh under way moves on a step: asked for, then asked for
 * again.
 */
export const requestFurniByRoom = (send: Send) => {
    const now = Date.now();

    if (now < nextRequestAt) return;

    send(new RequestFurniByRoomComposer({}));
    nextRequestAt = now + REQUEST_INTERVAL_MS;

    if (refresh !== null) {
        refresh = (refresh === 'scheduled') ? 'requested' : 'retried';
        scheduleFurniByRoomRefresh(send);
    }

    inventoryStore.getState().setFurniByRoomFailed(false);
};

/**
 * A new list drops the details known so far. A refresh not asked for yet keeps waiting; one that was
 * asked for is done.
 */
export const onFurniByRoomInventory = (send: Send, rooms: IFurniByRoomInventoryRoom[]) => {
    nextRequestAt = Date.now() + REQUEST_INTERVAL_MS;

    if (refresh === 'scheduled') scheduleFurniByRoomRefresh(send);
    else stopFurniByRoomRefresh();

    inventoryStore.getState().setFurniByRoomRooms(sortFurniByRoomRooms(rooms));
};

/**
 * Asks after a delay, if the room is still the one selected and the tab still shows. Selecting another
 * room takes the timer over.
 */
export const requestFurniByRoomDetails = (send: Send, roomId: number) => {
    clearTimeout(detailsTimer);

    if (inventoryStore.getState().furniByRoomDetails[roomId]) return;

    detailsTimer = setTimeout(() => {
        const askedAt = detailsAskedAt.get(roomId) ?? Number.NEGATIVE_INFINITY;

        if (!isFurniByRoomPageShown() || (inventoryStore.getState().furniByRoomSelectedRoomId !== roomId) || ((Date.now() - askedAt) < DETAILS_INTERVAL_MS)) return;

        send(new GetGuestRoomComposer({ roomId, enterRoom: false, roomForward: false }));
        detailsAskedAt.set(roomId, Date.now());
    }, DETAILS_DELAY_MS);
};

/**
 * Takes a room's details from a guest room answer, if the tab asked about it and the answer neither
 * enters nor forwards.
 */
export const onFurniByRoomGuestRoom = (data: GetGuestRoomResultMessageType) => {
    const room = data.roomInfo;

    if (data.enterRoom || data.roomForward || !detailsAskedAt.delete(room.roomId)) return;

    inventoryStore.getState().setFurniByRoomDetails(room.roomId, {
        description: room.description,
        ownerId: room.showOwner ? room.ownerId : 0,
        doorMode: room.doorMode,
    });
};

/** By the door mode, from the details where they are known. */
const isFurniByRoomFrozen = (room: IFurniByRoomInventoryRoom) => (inventoryStore.getState().furniByRoomDetails[room.roomId]?.doorMode ?? room.doorMode) === FURNI_BY_ROOM_FROZEN_DOOR_MODE;

/** After the confirmation: the room may have left the list or been frozen meanwhile. */
const pickUpFurniFromRoom = (send: Send, room: IFurniByRoomInventoryRoom) => {
    const { furniByRoomRooms, setFurniByRoomPickupRoomId } = inventoryStore.getState();

    if (!furniByRoomRooms?.some(entry => entry.roomId === room.roomId) || isFurniByRoomFrozen(room)) {
        showFurniByRoomError(t('generic.error', 'Something went wrong.'));

        return;
    }

    send(new PickUpAllItemsFromRoomComposer({ roomId: room.roomId }));

    pickupTimer = setTimeout(() => onPickUpAllItemsFromRoomResult(send, room.roomId, false), PICKUP_TIMEOUT_MS);
    setFurniByRoomPickupRoomId(room.roomId);
};

/**
 * A frozen room is refused with an alert, any other asks first. Does nothing while a confirmation or a
 * pick-up is open.
 */
export const askToPickUpFurniFromRoom = (send: Send, roomId: number) => {
    const { furniByRoomRooms, furniByRoomPickupRoomId } = inventoryStore.getState();
    const room = furniByRoomRooms?.find(entry => entry.roomId === roomId);

    if (!room || (pickupConfirmId !== undefined) || (furniByRoomPickupRoomId !== -1)) return;

    if (isFurniByRoomFrozen(room)) {
        showFurniByRoomError(t('inventory.furnibyroom.frozen', 'This room is closed to any sort of activity.'));

        return;
    }

    const title = t('inventory.furnibyroom.pickupfurnifromhere', 'Pick up furni from here');
    const message = t('inventory.furnibyroom.pickupall.description', '', { roomname: room.roomName }) || `Are you sure you want to pick up all your furni from ${room.roomName}?`;

    pickupConfirmId = systemStore.getState().showConfirm(title, message, () => pickUpFurniFromRoom(send, room), {
        onClose: () => {
            pickupConfirmId = undefined;
        },
    });
};

/** The answer to a pick-up, or its timeout. */
export const onPickUpAllItemsFromRoomResult = (send: Send, roomId: number, success: boolean) => {
    const { furniByRoomPickupRoomId, setFurniByRoomPickupRoomId } = inventoryStore.getState();

    if (furniByRoomPickupRoomId !== roomId) return;

    clearTimeout(pickupTimer);
    pickupTimer = undefined;
    setFurniByRoomPickupRoomId(-1);

    if (!success) {
        showFurniByRoomError(t('generic.error', 'Something went wrong.'));

        return;
    }

    refresh = 'scheduled';
    scheduleFurniByRoomRefresh(send);
};
