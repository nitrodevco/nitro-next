/**
 * The wired trading store: chests, contracts, transaction logs, reward popups and the wired trade,
 * one slice each. An app-wide singleton, because the windows are opened by packets, not by the user,
 * so the handlers need somewhere to write whether a window is up.
 *
 * `resetRoom` (Flash's `REE_DISPOSED`) closes the chest, log, contract and reward windows. The
 * rewards stay openable from their bubbles, and the wired trade, an inventory thing in Flash, is not
 * tied to the room.
 */
import { createStore } from 'zustand';

import { createWiredChestSlice, WiredChestSlice, WiredChestSliceInitialState } from './WiredChestSlice';
import { createWiredContractSlice, WiredContractSlice, WiredContractSliceInitialState } from './WiredContractSlice';
import { createWiredRewardSlice, WiredRewardSlice } from './WiredRewardSlice';
import { createWiredTradeSlice, WiredTradeSlice } from './WiredTradeSlice';
import { createWiredTransactionsSlice, WiredTransactionsSlice } from './WiredTransactionsSlice';

type Actions = {
    resetRoom: () => void;
};

export type WiredTradingStore = Actions & WiredChestSlice & WiredContractSlice & WiredTransactionsSlice & WiredRewardSlice & WiredTradeSlice;

export const createWiredTradingStore = () => createStore<WiredTradingStore>()((set, get, store) => ({
    resetRoom: () => set({
        ...structuredClone(WiredChestSliceInitialState),
        ...structuredClone(WiredContractSliceInitialState),
        transactionLogsVisible: false,
        transactionDetailsVisible: false,
        rewardViews: [],
    }),
    ...createWiredChestSlice(set, get, store),
    ...createWiredContractSlice(set, get, store),
    ...createWiredTransactionsSlice(set, get, store),
    ...createWiredRewardSlice(set, get, store),
    ...createWiredTradeSlice(set, get, store),
}));

export const wiredTradingStore = createWiredTradingStore();
