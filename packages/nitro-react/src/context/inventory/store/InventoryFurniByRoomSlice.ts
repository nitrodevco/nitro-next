/**
 * The inventory's `furni_by_room` tab of Habbo's build 116 - what its controller
 * (`UnknownClass_8f8603`) holds between packets that the page draws: the rooms where the user's
 * furniture stands, whether they could not be had, the details the guest room answers gave of
 * them, the room selected and the room whose pick-up awaits its answer.
 *
 * The controller's timers and its record of which rooms it asked about are
 * `inventoryFurniByRoomCommands`'s; the filters are the page's. Nothing here is per room session:
 * the list is the user's, wherever they are. The tab exists only with the configuration's
 * `enable_furni_by_room_fetching` (`HabboInventory.unk_ff87c0`).
 */
import { IFurniByRoomInventoryRoom } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** `ObfClass_8l.unk_3411ac`: the door mode build 116 reads as a frozen room, from which nothing is picked up (`isFrozen`). */
export const FURNI_BY_ROOM_FROZEN_DOOR_MODE = 6;

/** One entry of `unk_d43e2a`: what `GetGuestRoomResult` told of a room the page asked about. */
export interface InventoryFurniByRoomDetails {
    description: string;
    /** The owner's id, 0 for a room that does not show its owner (`showOwner`): the owner link is off then. */
    ownerId: number;
    doorMode: number;
}

type State = {
    /** `_rooms`: the last list, most furni first; `null` until one arrives. */
    furniByRoomRooms: IFurniByRoomInventoryRoom[] | null;
    /** `unk_c4bce6`: the list could not be had - "Could not load rooms" until a request goes out again. */
    furniByRoomFailed: boolean;
    /** `unk_d43e2a`: each asked room's details, by room id - emptied by every list. */
    furniByRoomDetails: Readonly<Record<number, InventoryFurniByRoomDetails>>;
    /** `obf_yo.room.roomId`: the room selected in the list, -1 for none. */
    furniByRoomSelectedRoomId: number;
    /** `unk_c7b8ae.roomId`: the room whose pick-up awaits its answer, -1 for none - the button is disabled meanwhile. */
    furniByRoomPickupRoomId: number;
};

type Actions = {
    /** The list listener: the rooms, sorted already; the details known go, and the list is no longer failed. */
    setFurniByRoomRooms: (rooms: IFurniByRoomInventoryRoom[]) => void;
    /** `unk_8df9b5`. */
    setFurniByRoomFailed: (failed: boolean) => void;
    /** The guest room listener: a room's details. */
    setFurniByRoomDetails: (roomId: number, details: InventoryFurniByRoomDetails) => void;
    /** `selectRoom`, or the list's first room as it is drawn again (`updateView`); -1 when it shows none. */
    selectFurniByRoomRoom: (roomId: number) => void;
    setFurniByRoomPickupRoomId: (roomId: number) => void;
};

export const InventoryFurniByRoomSliceInitialState: State = {
    furniByRoomRooms: null,
    furniByRoomFailed: false,
    furniByRoomDetails: {},
    furniByRoomSelectedRoomId: -1,
    furniByRoomPickupRoomId: -1,
};

export type InventoryFurniByRoomSlice = State & Actions;

export const createInventoryFurniByRoomSlice: StateCreator<InventoryFurniByRoomSlice, [], [], InventoryFurniByRoomSlice> = set => ({
    ...InventoryFurniByRoomSliceInitialState,
    setFurniByRoomRooms: furniByRoomRooms => set({ furniByRoomRooms, furniByRoomDetails: {}, furniByRoomFailed: false }),
    setFurniByRoomFailed: furniByRoomFailed => set(x => ((x.furniByRoomFailed === furniByRoomFailed) ? x : { furniByRoomFailed })),
    setFurniByRoomDetails: (roomId, details) => set(x => ({ furniByRoomDetails: { ...x.furniByRoomDetails, [roomId]: details } })),
    selectFurniByRoomRoom: furniByRoomSelectedRoomId => set(x => ((x.furniByRoomSelectedRoomId === furniByRoomSelectedRoomId) ? x : { furniByRoomSelectedRoomId })),
    setFurniByRoomPickupRoomId: furniByRoomPickupRoomId => set({ furniByRoomPickupRoomId }),
});
