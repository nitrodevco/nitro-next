/**
 * The limited edition raffle of the open purchase confirmation (`PurchaseConfirmationDialog`): it
 * runs from the raffle being entered until its result, which also closes the dialog.
 */
import { StateCreator } from 'zustand';

type State = {
    ltdRaffleRunning: boolean;
};

type Actions = {
    setLtdRaffleRunning: (ltdRaffleRunning: boolean) => void;
};

export const CatalogLimitedEditionSliceInitialState: State = {
    ltdRaffleRunning: false,
};

export type CatalogLimitedEditionSlice = State & Actions;

export const createCatalogLimitedEditionSlice: StateCreator<CatalogLimitedEditionSlice, [], [], CatalogLimitedEditionSlice> = set => ({
    ...CatalogLimitedEditionSliceInitialState,
    setLtdRaffleRunning: ltdRaffleRunning => set({ ltdRaffleRunning }),
});
