/**
 * The transfer tab (`TransferNftsTab`): the silver fee, the wallets it may transfer to, the wallet
 * picked, whether a transfer is on its way and the transfer button. The wallets listed are all of
 * them when the tab is built after they arrived, but the non-Collector ones on every later update,
 * as in Flash.
 */
import { StateCreator } from 'zustand';

type State = {
    transferFeePending: boolean;
    transferWaitingForAddresses: boolean;
    transferFee: number;
    transferring: boolean;
    /** `null` until the menu is filled. */
    transferWallets: string[] | null;
    transferSelectedIndex: number;
    transferButtonEnabled: boolean;
};

type Actions = {
    patchCollectiblesTransfer: (patch: Partial<State>) => void;
};

export const CollectiblesTransferSliceInitialState: State = {
    transferFeePending: false,
    transferWaitingForAddresses: false,
    transferFee: 0,
    transferring: false,
    transferWallets: null,
    transferSelectedIndex: -1,
    transferButtonEnabled: true,
};

export type CollectiblesTransferSlice = State & Actions;

export const createCollectiblesTransferSlice: StateCreator<CollectiblesTransferSlice, [], [], CollectiblesTransferSlice> = set => ({
    ...CollectiblesTransferSliceInitialState,
    patchCollectiblesTransfer: patch => set(patch),
});
