/**
 * The transaction log windows: a page of a chest's or the room's log, and one transaction's details.
 * Each keeps the last packet it accepted and whether its window is up; a new packet shows the window
 * again.
 *
 * The reference server (turbo-cloud) implements none of the transaction packets; Flash's behaviour
 * is the specification.
 */
import type { IWiredTransactionDetails, IWiredTransactionLogList } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** The log window's page size, and how it knows a page is its own. */
export const WIRED_TRANSACTION_PAGE_SIZE = 25;
/** The size of the wired menu's preview of the room log, which the log window leaves alone. */
export const WIRED_TRANSACTIONS_PREVIEW_AMOUNT = 10;

type State = {
    transactionLogs: IWiredTransactionLogList | undefined;
    transactionLogsVisible: boolean;
    transactionDetails: IWiredTransactionDetails | undefined;
    transactionDetailsVisible: boolean;
};

type Actions = {
    showTransactionLogs: (logs: IWiredTransactionLogList) => void;
    hideTransactionLogs: () => void;
    showTransactionDetails: (details: IWiredTransactionDetails) => void;
    hideTransactionDetails: () => void;
};

export const WiredTransactionsSliceInitialState: State = {
    transactionLogs: undefined,
    transactionLogsVisible: false,
    transactionDetails: undefined,
    transactionDetailsVisible: false,
};

export type WiredTransactionsSlice = State & Actions;

export const createWiredTransactionsSlice: StateCreator<WiredTransactionsSlice, [], [], WiredTransactionsSlice> = set => ({
    ...WiredTransactionsSliceInitialState,
    showTransactionLogs: transactionLogs => set({ transactionLogs, transactionLogsVisible: true }),
    hideTransactionLogs: () => set({ transactionLogsVisible: false }),
    showTransactionDetails: transactionDetails => set({ transactionDetails, transactionDetailsVisible: true }),
    hideTransactionDetails: () => set({ transactionDetailsVisible: false }),
});
