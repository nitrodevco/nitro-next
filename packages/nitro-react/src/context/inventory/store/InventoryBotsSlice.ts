/**
 * The inventory's bots (`BotsModel`): every bot the user owns, which one is selected, and whether
 * the list has arrived.
 *
 * The bots tab shows only with `inventory.bots.enabled`, as in Flash.
 */
import { IBotData } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { keepInventorySelection } from './inventorySelection';

export type InventoryBot = IBotData;

type State = {
    /** The owned bots in grid order. */
    bots: InventoryBot[];
    /** The selected bot's id, -1 for none. */
    botSelectedId: number;
    /** The list has arrived. */
    botListInitialized: boolean;
};

type Actions = {
    /** Takes a complete list: bots gone are removed, new ones added, the rest left as they are. */
    updateBots: (bots: Map<number, InventoryBot>) => void;
    /** A bot id already held is left as it is. */
    addBot: (bot: InventoryBot) => void;
    removeBot: (botId: number) => void;
    selectBot: (botId: number) => void;
};

export const InventoryBotsSliceInitialState: State = {
    bots: [],
    botSelectedId: -1,
    botListInitialized: false,
};

export type InventoryBotsSlice = State & Actions;

export const createInventoryBotsSlice: StateCreator<InventoryBotsSlice, [], [], InventoryBotsSlice> = set => ({
    ...InventoryBotsSliceInitialState,
    updateBots: incoming => set((x) => {
        const kept = x.bots.filter(bot => incoming.has(bot.id));
        const held = new Set(kept.map(bot => bot.id));
        const bots = [ ...kept, ...[ ...incoming.values() ].filter(bot => !held.has(bot.id)) ];

        return { bots, botSelectedId: keepInventorySelection(bots, x.botSelectedId), botListInitialized: true };
    }),
    addBot: bot => set((x) => {
        if (x.bots.some(held => held.id === bot.id)) return x;

        const bots = [ ...x.bots, bot ];

        return { bots, botSelectedId: keepInventorySelection(bots, x.botSelectedId) };
    }),
    removeBot: botId => set((x) => {
        if (!x.bots.some(bot => bot.id === botId)) return x;

        const bots = x.bots.filter(bot => bot.id !== botId);

        return { bots, botSelectedId: keepInventorySelection(bots, x.botSelectedId) };
    }),
    selectBot: botSelectedId => set({ botSelectedId }),
});
