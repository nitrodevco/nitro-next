/**
 * The catalogue window's purchase flow outside the page's widgets, mounted once per catalogue
 * window, hidden or not:
 * - Opening or closing the window cancels an offer still in the mover, and opening it with new
 *   additions still pending sends `MarkCatalogNewAdditionsPageOpened` once. The mover's own hiding and
 *   showing are no toggle.
 * - A placed object, for a drag this catalogue started.
 * - `INIT_PURCHASE` on the page on show, answered from what the purchase widget recorded, so that a
 *   drop still buys while the dragged-from window is hidden and its widgets unmounted.
 */
import { RoomEngineObjectEvent, RoomEngineObjectPlacedEvent, RoomEngineObjectPlacedOnUserEvent } from '@nitrodevco/nitro-api';
import { useEffect, useRef } from 'react';

import { afterCatalogToggle, initPurchaseFromPurchaseWidget, onObjectPlacedInRoom, onObjectPlacedOnUser } from '#base/commands';
import { CatalogWidgetEventEnum, getCatalogWindowName, useCatalogStore, useCatalogStoreApi, useCatalogType } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useIsWindowVisible } from '#base/context/system';

import { useRoomEventDispatcher } from '../room/useRoomEventDispatcher';

export const useCatalogPurchaseFlow = () => {
    const store = useCatalogStoreApi();
    const catalogType = useCatalogType();
    const activePage = useCatalogStore(x => x.activePage);
    const isVisible = useIsWindowVisible(getCatalogWindowName(catalogType));
    const wasVisible = useRef(isVisible);
    const { send } = useWebSocketContext();

    useEffect(() => {
        if (wasVisible.current === isVisible) return;

        wasVisible.current = isVisible;

        afterCatalogToggle(send, store, isVisible);
    }, [ isVisible ]);

    useRoomEventDispatcher<RoomEngineObjectPlacedEvent>(RoomEngineObjectEvent.PLACED, event => onObjectPlacedInRoom(send, store, event));
    useRoomEventDispatcher<RoomEngineObjectPlacedOnUserEvent>(RoomEngineObjectEvent.PLACED_ON_USER, event => onObjectPlacedOnUser(store, event));

    useEffect(() => activePage?.events.addEventListener(CatalogWidgetEventEnum.INIT_PURCHASE, () => initPurchaseFromPurchaseWidget(store)), [ activePage ]);
};
