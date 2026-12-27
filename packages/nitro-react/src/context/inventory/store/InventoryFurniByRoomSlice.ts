/**
 * The inventory's By Room tab: the rooms the user's furniture stands in. The list is the user's, so it
 * does not reset with the room. The timers are in `inventoryFurniByRoomCommands`, the filters in the
 * page.
 */
import { IFurniByRoomInventoryRoom } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** The door mode of a frozen room, from which nothing can be picked up. */
export const FURNI_BY_ROOM_FROZEN_DOOR_MODE = 6;

/** What the guest room answer told of a room. */
export interface InventoryFurniByRoomDetails {
    description: string;
    /** 0 for a room that does not show its owner. */
    ownerId: number;
    doorMode: number;
}

type State = {
    /** Most furni first; `null` until the first list arrives. */
    furniByRoomRooms: IFurniByRoomInventoryRoom[] | null;
    /** The list could not be loaded; cleared when a request goes out again. */
    furniByRoomFailed: boolean;
    /** By room id; emptied by every new list. */
    furniByRoomDetails: Readonly<Record<number, InventoryFurniByRoomDetails>>;
    /** -1 for none. */
    furniByRoomSelectedRoomId: number;
    /** The room whose pick-up awaits its answer, -1 for none. */
    furniByRoomPickupRoomId: number;
};

type Actions = {
    /** Expects them sorted. Drops the known details and the failed mark. */
    setFurniByRoomRooms: (rooms: IFurniByRoomInventoryRoom[]) => void;
    setFurniByRoomFailed: (failed: boolean) => void;
    setFurniByRoomDetails: (roomId: number, details: InventoryFurniByRoomDetails) => void;
    /** -1 when the list shows none. */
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
