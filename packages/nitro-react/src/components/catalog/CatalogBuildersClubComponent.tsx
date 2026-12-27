import { RoomEngineObjectEvent } from '@nitrodevco/nitro-api';
import { BuildersClubQueryFurniCountComposer, GetCatalogIndexComposer } from '@nitrodevco/nitro-packets';
import { useEffect, useRef } from 'react';

import { useCatalogRootNode, useCatalogStoreApi, useCatalogType } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigBoolean, useIsWindowVisible, useWindowParams } from '#base/context/system';
import { bridgeCatalogRoomChanged, registerCatalogBuildersClubHandlers, registerCatalogHandlers } from '#base/handlers';
import { useCatalogPageRequest, useCatalogPurchaseFlow, useRegisterHandlers, useRoomEventDispatcher } from '#base/hooks';
import { CatalogView } from '#base/views/catalog/CatalogView';

/**
 * The Builders Club catalogue's mount, inside the provider of its own store (`CatalogWrapper`). It
 * registers the catalogue's own packets, the Builders Club membership and furni count, and the
 * room-changed bridge; the listeners of the normal catalogue's pages stay with that window, as no
 * Builders Club layout is one of them.
 *
 * Until its index is in, it asks for it when the window opens, and when anything in the room is
 * selected while `builders.club.enabled` is on, so the infostand knows the membership before the
 * catalogue was ever opened. The first such time also asks for the furni count; once that is asked
 * for, every later opening of the window asks for it again, but not a reopening after a placement
 * and not a toggle that hides it.
 */
export const CatalogBuildersClubComponent = () => {
    const isVisible = useIsWindowVisible('builders_catalog');
    const catalogType = useCatalogType();
    const rootNode = useCatalogRootNode();
    const buildersClubEnabled = useConfigBoolean('builders.club.enabled');
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const furniCountRequested = useRef(false);
    const wasVisible = useRef(isVisible);
    const { reopenedByPlacement } = useWindowParams('builders_catalog');

    useRegisterHandlers(socket => registerCatalogHandlers(store, socket));
    useRegisterHandlers(socket => registerCatalogBuildersClubHandlers(store, socket));
    useRegisterHandlers(() => bridgeCatalogRoomChanged(store));
    useCatalogPageRequest();
    // A builders club offer dragged into the room is bought by placing it (`onObjectPlacedInRoom`).
    useCatalogPurchaseFlow();

    const requestIndex = () => {
        send(new GetCatalogIndexComposer({ catalogType }));

        if (furniCountRequested.current) return;

        furniCountRequested.current = true;
        send(new BuildersClubQueryFurniCountComposer({}));
    };

    useRoomEventDispatcher(RoomEngineObjectEvent.SELECTED, () => {
        if (buildersClubEnabled && !rootNode) requestIndex();
    });

    // Before the index request below, so the first opening's count is that request's only.
    useEffect(() => {
        const opened = isVisible && !wasVisible.current;

        wasVisible.current = isVisible;

        if (opened && furniCountRequested.current && !reopenedByPlacement) send(new BuildersClubQueryFurniCountComposer({}));
    }, [ isVisible ]);

    useEffect(() => {
        if (!isVisible || rootNode) return;

        requestIndex();
    }, [ isVisible, rootNode, catalogType ]);

    if (!isVisible) return null;

    return <CatalogView />;
};
