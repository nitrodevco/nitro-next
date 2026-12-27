/**
 * The Builders Club packets the catalogue listens to. The subscription status and furni count are
 * stored, tell the open page of each catalogue the membership changed
 * (`CWE_BUILDER_SUBSCRIPTION_UPDATED`) and refresh the header's status. `YouAreOwnerMessage` is
 * counted for the builder widget to act on (`CatalogBuildersClubSlice`). Only the Builders Club
 * window registers these, so its store holds the one copy and the notifications show once.
 *
 * The floor plan editor takes the subscription packet too and keeps its own countdown
 * (`registerRoomFloorPlanHandlers`). Flash also tells the web page, which this client does not have.
 */
import { BuildersClubFurniCountMessage, BuildersClubSubscriptionStatusMessage, YouAreOwnerMessage } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { dispatchBuilderSubscriptionUpdated, refreshBuilderStatus } from '#base/commands';
import { CatalogStore } from '#base/context/catalog';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerCatalogBuildersClubHandlers = (store: StoreApi<CatalogStore>, { subscribe }: WebSocketConnection) => {
    const { setBuildersClubSubscription, setBuilderFurniCount, countYouAreOwner } = store.getState();

    return subscribeAll(subscribe, [
        on(BuildersClubSubscriptionStatusMessage, (data) => {
            setBuildersClubSubscription(data.secondsLeft, data.secondsLeftWithGrace, data.furniLimit, data.maxFurniLimit, performance.now());
            dispatchBuilderSubscriptionUpdated();
            refreshBuilderStatus(store);
        }),

        on(BuildersClubFurniCountMessage, (data) => {
            setBuilderFurniCount(data.furniCount);
            dispatchBuilderSubscriptionUpdated();
            refreshBuilderStatus(store);
        }),

        on(YouAreOwnerMessage, () => countYouAreOwner()),
    ]);
};
