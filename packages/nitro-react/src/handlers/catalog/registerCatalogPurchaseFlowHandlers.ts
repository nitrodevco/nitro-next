/**
 * The purchase flow's packets that feed the gift dialog and the new additions mark:
 *
 * - Gift wrapping configuration (boxes, ribbons, colours, price), asked for when the catalogue first
 *   opens.
 * - Gift receiver not found: the give button works again, and an alert says why (Flash enables the
 *   button once more when that alert closes; it is already enabled here).
 * - The index's `newAdditionsAvailable`, which is cleared with `MarkCatalogNewAdditionsPageOpened`
 *   when the index opens on them (`useCatalogPageRequest`) or the next time the window opens
 *   (`useCatalogPurchaseFlow`). The rest of the index is `registerCatalogHandlers`'.
 *
 * Window-scoped like the store it writes: `CatalogComponent` registers it.
 */
import { CatalogIndexMessage, GiftReceiverNotFoundEventMessage, GiftWrappingConfigurationEventMessage } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { CatalogStore } from '#base/context/catalog';
import { WebSocketConnection } from '#base/context/communication';
import { systemStore } from '#base/context/system';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerCatalogPurchaseFlowHandlers = (store: StoreApi<CatalogStore>, { subscribe }: WebSocketConnection) => {
    const { setGiftWrappingConfiguration, setGiveGiftEnabled, setNewAdditionsAvailable } = store.getState();

    return subscribeAll(subscribe, [
        on(GiftWrappingConfigurationEventMessage, data => setGiftWrappingConfiguration({
            isEnabled: data.isWrappingEnabled,
            price: data.wrappingPrice,
            stuffTypes: data.stuffTypes,
            boxTypes: data.boxTypes,
            ribbonTypes: data.ribbonTypes,
            defaultStuffTypes: data.defaultStuffTypes,
        })),

        on(GiftReceiverNotFoundEventMessage, () => {
            if (!store.getState().activePurchase) return;

            setGiveGiftEnabled(true);

            const { showAlert, getLocalizationValue } = systemStore.getState();

            showAlert(getLocalizationValue('catalog.gift_wrapping.receiver_not_found.title'), getLocalizationValue('catalog.gift_wrapping.receiver_not_found.info'));
        }),

        on(CatalogIndexMessage, (data) => {
            if (data.catalogType !== store.getState().catalogType) return;

            setNewAdditionsAvailable(data.newAdditionsAvailable);
        }),
    ]);
};
