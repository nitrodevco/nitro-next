/**
 * What the inventory keeps between packets (`HabboInventory`), one slice each, including the object
 * mover flag the three placing pages share and the unseen item tracker behind every "new" count.
 *
 * An app-wide singleton: the furni list arrives and changes while the window is closed, a trade may
 * open with the window shut, and a window-scoped store would forget all of it on close.
 */
import { createStore } from 'zustand';

import { createInventoryBadgesSlice, InventoryBadgesSlice } from './InventoryBadgesSlice';
import { createInventoryBotsSlice, InventoryBotsSlice } from './InventoryBotsSlice';
import { createInventoryFurniByRoomSlice, InventoryFurniByRoomSlice } from './InventoryFurniByRoomSlice';
import { createInventoryFurniFilterSlice, InventoryFurniFilterSlice } from './InventoryFurniFilterSlice';
import { createInventoryFurniSlice, InventoryFurniSlice } from './InventoryFurniSlice';
import { createInventoryMarketplaceSlice, InventoryMarketplaceSlice } from './InventoryMarketplaceSlice';
import { createInventoryPetsSlice, InventoryPetsSlice } from './InventoryPetsSlice';
import { createInventoryPlacementSlice, InventoryPlacementSlice } from './InventoryPlacementSlice';
import { createInventoryRecyclerSlice, InventoryRecyclerSlice } from './InventoryRecyclerSlice';
import { createInventoryTradingSlice, InventoryTradingSlice } from './InventoryTradingSlice';
import { createInventoryUnseenSlice, InventoryUnseenSlice } from './InventoryUnseenSlice';

/**
 * The page the window last showed, which the toolbar's click brings back (a collectibles page
 * toggles furni).
 */
interface InventoryLastPageSlice {
    lastPage: 'furni' | 'furni_by_room' | 'pets' | 'bots' | 'badges';
    setLastPage: (lastPage: InventoryLastPageSlice['lastPage']) => void;
}

export type InventoryStore = InventoryLastPageSlice & InventoryFurniSlice & InventoryFurniFilterSlice & InventoryFurniByRoomSlice & InventoryBadgesSlice & InventoryPetsSlice & InventoryBotsSlice & InventoryTradingSlice & InventoryPlacementSlice & InventoryMarketplaceSlice & InventoryRecyclerSlice & InventoryUnseenSlice;

export const createInventoryStore = () => createStore<InventoryStore>()((set, get, store) => ({
    lastPage: 'furni',
    setLastPage: lastPage => set({ lastPage }),
    ...createInventoryFurniSlice(set, get, store),
    ...createInventoryFurniFilterSlice(set, get, store),
    ...createInventoryFurniByRoomSlice(set, get, store),
    ...createInventoryBadgesSlice(set, get, store),
    ...createInventoryPetsSlice(set, get, store),
    ...createInventoryBotsSlice(set, get, store),
    ...createInventoryTradingSlice(set, get, store),
    ...createInventoryPlacementSlice(set, get, store),
    ...createInventoryMarketplaceSlice(set, get, store),
    ...createInventoryRecyclerSlice(set, get, store),
    ...createInventoryUnseenSlice(set, get, store),
}));

export const inventoryStore = createInventoryStore();
