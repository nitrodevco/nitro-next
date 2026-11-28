/**
 * What the inventory's `furni_by_room` tab of Habbo's build 116 does - the methods of its
 * controller `UnknownClass_8f8603` that talk to the server: asking for the rooms where the user's
 * furniture stands (`categorySwitch` -> `unk_3f9094`) at most once in 20 s, refreshing them after a
 * pick-up (`unk_110e28`'s steps, `unk_e755c5`), asking for the selected room's details 300 ms after
 * it is selected (`unk_e454a7`) and taking them from the guest room answer, and picking up all the
 * user's furniture from a room - its confirmation, the refusal for a frozen room and the 15 s wait
 * for the answer (`unk_9080e3`, `unk_f92b0c`, `unk_6d4751`).
 *
 * The timers and the record of which rooms' details were asked for are this module's, as they are
 * the controller's own fields; what the page draws is in `InventoryFurniByRoomSlice`.
 *
 * Build 116 also marks the list failed when its request cannot be sent (`connection.send`
 * answering false). The port's `send` says nothing of that, so a request is taken as sent: the
 * list is marked failed only when the refresh after a pick-up goes unanswered twice.
 */
import { GetGuestRoomComposer, GetGuestRoomResultMessageType, IFurniByRoomInventoryRoom, PickUpAllItemsFromRoomComposer, RequestFurniByRoomComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { FURNI_BY_ROOM_FROZEN_DOOR_MODE, inventoryStore } from '#base/context/inventory';
import { configBoolean, systemStore, translate as t } from '#base/context/system';
import { sortFurniByRoomRooms } from '#base/utils';

/** `unk_446a53`: the list is asked for at most this often. */
const REQUEST_INTERVAL_MS = 20000;
/** `unk_ecb599`: how long a room stays selected before its details are asked for. */
const DETAILS_DELAY_MS = 300;
/** `unk_fa684d`: a room's details are asked for again only this long after an unanswered request. */
const DETAILS_INTERVAL_MS = 5000;
/** `unk_0ff87f`: how long a pick-up waits for its answer before it is taken as failed. */
const PICKUP_TIMEOUT_MS = 15000;

/**
 * `unk_110e28`, the refresh after a pick-up: waiting for the 20 s since the last request, asked
 * for, asked for a second time.
 */
type FurniByRoomRefresh = 'scheduled' | 'requested' | 'retried';

/** `unk_69780b`: no list is asked for before this time. */
let nextRequestAt = Number.NEGATIVE_INFINITY;
let refresh: FurniByRoomRefresh | null = null;
/** `unk_f76afe`: the refresh's next step. */
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
/** `unk_2c3e50`: the selected room's details, about to be asked for. */
let detailsTimer: ReturnType<typeof setTimeout> | undefined;
/** `unk_46f0f3`: when each room's details were asked for, until they arrive. */
const detailsAskedAt = new Map<number, number>();
/** `unk_c7b8ae.timer`: the pick-up's wait for its answer (the room is the slice's `furniByRoomPickupRoomId`). */
let pickupTimer: ReturnType<typeof setTimeout> | undefined;
/** `unk_1d7259`: the pick-up's confirmation while it is up. */
let pickupConfirmId: number | undefined;

/** `getCategoryViewId() === 'furni_by_room'` and the page window visible: the inventory is open on the tab. */
const isFurniByRoomPageShown = () => configBoolean('enable_furni_by_room_fetching') && (systemStore.getState().visibleWindows.inventory?.tab === 'furni_by_room');

/** `unk_5ddc21`: the alert the tab's refusals and failures end on. */
const showFurniByRoomError = (message: string) => systemStore.getState().showAlert(t('generic.error_title', 'Oops!'), message);

/** `unk_26089d`: the refresh is over, its timer stopped. */
const stopFurniByRoomRefresh = () => {
    clearTimeout(refreshTimer);
    refreshTimer = undefined;
    refresh = null;
};

/**
 * `unk_e755c5`: the refresh's next step, once the 20 s since the last request are up - the list
 * asked for (again), or, after the second request went unanswered too, the list marked failed.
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
 * `categorySwitch('furni_by_room')` -> `unk_3f9094`, each time the tab is shown: the list is asked
 * for unless that was done less than 20 s ago, and is no longer failed. A refresh under way moves
 * on a step - asked for, or asked for again - and waits 20 s for its answer.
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
 * The list listener: the next request is 20 s off again, a refresh still waiting to be asked
 * keeps waiting and one that was asked is done, and the rooms go in, most furni first, without
 * the details known of the last list's.
 */
export const onFurniByRoomInventory = (send: Send, rooms: IFurniByRoomInventoryRoom[]) => {
    nextRequestAt = Date.now() + REQUEST_INTERVAL_MS;

    if (refresh === 'scheduled') scheduleFurniByRoomRefresh(send);
    else stopFurniByRoomRefresh();

    inventoryStore.getState().setFurniByRoomRooms(sortFurniByRoomRooms(rooms));
};

/**
 * `selectRoom` -> `unk_e454a7`: a room selected whose details are not known has them asked for
 * 300 ms later - if it is still the one selected, the tab still shows, and it was not asked about
 * in the last 5 s. A room selected before then takes the timer over.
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
 * The guest room listener: an answer that neither enters nor forwards, for a room the tab asked
 * about, gives that room's description, owner (none unless the room shows it) and door mode.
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

/** `isFrozen`: the room's door mode, from its details where they are known, is the frozen one. */
const isFurniByRoomFrozen = (room: IFurniByRoomInventoryRoom) => (inventoryStore.getState().furniByRoomDetails[room.roomId]?.doorMode ?? room.doorMode) === FURNI_BY_ROOM_FROZEN_DOOR_MODE;

/**
 * `unk_f92b0c`, the confirmation's ok: the pick-up is sent for a room the list still holds and
 * that is not frozen - or the error alert says it was not - and then waits 15 s for its answer,
 * the button disabled.
 */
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
 * `unk_9080e3`, `pickup_furni`'s click on the selected room: refused with an alert for a frozen
 * room, otherwise asked first. Nothing happens while the confirmation is up or a pick-up waits.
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

/**
 * `unk_6d4751`, the pick-up's answer or its timeout, for the room that waits: the button is enabled
 * again; a success has the list asked for again once the 20 s since the last request are up, a
 * failure says so.
 */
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
