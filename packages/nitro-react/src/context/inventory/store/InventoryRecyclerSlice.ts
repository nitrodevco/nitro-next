/**
 * The inventory's side of the recycler (`RecyclerModel`): whether it runs (`state`, active while the
 * catalogue's recycler page is up, which also shows the recycle mark on the furni thumbs) and the
 * items locked into its slots, by strip id (none while it is stopped).
 */
import { StateCreator } from 'zustand';

export const INVENTORY_RECYCLER_STATE_READY = 0;
export const INVENTORY_RECYCLER_STATE_ACTIVE = 1;

type State = {
    recyclerState: number;
    recyclerItemIds: readonly number[] | undefined;
};

type Actions = {
    setRecyclerState: (state: number) => void;
    setRecyclerItemIds: (itemIds: readonly number[] | undefined) => void;
};

export const InventoryRecyclerSliceInitialState: State = {
    recyclerState: INVENTORY_RECYCLER_STATE_READY,
    recyclerItemIds: undefined,
};

export type InventoryRecyclerSlice = State & Actions;

export const createInventoryRecyclerSlice: StateCreator<InventoryRecyclerSlice, [], [], InventoryRecyclerSlice> = set => ({
    ...InventoryRecyclerSliceInitialState,
    setRecyclerState: recyclerState => set({ recyclerState }),
    setRecyclerItemIds: recyclerItemIds => set({ recyclerItemIds }),
});
