/**
 * Whether the inventory is what put something into the room's object mover.
 *
 * The window hides while the ghost is out, because it covers the room the item is dropped into; once
 * the item is placed (`REOE_PLACED`) the window comes back and the flag is cleared. The room's
 * `objectPlacementSource` cannot say whether a placement is running, as it starts out naming the
 * inventory.
 *
 * All three placing pages share it: only one placement can be out at a time.
 */
import { StateCreator } from 'zustand';

type State = {
    /** A placement of ours is out and the window is hidden for it. */
    inventoryMoverRequested: boolean;
    /**
     * The strip id of the furni the furni page put into the mover, or -1 for a page that does not
     * continue (pets, bots) or when none is out.
     */
    inventoryMoverItemId: number;
};

type Actions = {
    setInventoryMoverRequested: (requested: boolean) => void;
    setInventoryMoverItemId: (itemId: number) => void;
};

export const InventoryPlacementSliceInitialState: State = {
    inventoryMoverRequested: false,
    inventoryMoverItemId: -1,
};

export type InventoryPlacementSlice = State & Actions;

export const createInventoryPlacementSlice: StateCreator<InventoryPlacementSlice, [], [], InventoryPlacementSlice> = set => ({
    ...InventoryPlacementSliceInitialState,
    setInventoryMoverRequested: inventoryMoverRequested => set({ inventoryMoverRequested }),
    setInventoryMoverItemId: inventoryMoverItemId => set({ inventoryMoverItemId }),
});
