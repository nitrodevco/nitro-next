/**
 * When a room session starts or ends, the catalogue page on show hears `CWE_ROOM_CHANGED` (the
 * builders club placement widget re-checks whether its offer can be placed, the product view its
 * room preview). The room session is `roomStore.room`. Not a packet listener: it returns the store
 * subscription's unsubscribe, and `CatalogComponent` registers it with its packet handlers.
 */
import { StoreApi } from 'zustand';

import { CatalogStore, CatalogWidgetEventEnum } from '#base/context/catalog';
import { roomStore } from '#base/context/room';

export const bridgeCatalogRoomChanged = (store: StoreApi<CatalogStore>) => roomStore.subscribe((state, previous) => {
    if (state.room === previous.room) return;

    store.getState().activePage?.dispatchWidgetEvent({ type: CatalogWidgetEventEnum.ROOM_CHANGED });
});
