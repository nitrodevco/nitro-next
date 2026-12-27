/**
 * What the inventory's badges page sends (`BadgesModel`). The owned codes are read from
 * `inventoryStore`'s `badgeCodes`.
 */
import { GetBadgesComposer, SetActivatedBadgesComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { inventoryStore } from '#base/context/inventory';

/** Asks once, while the model is empty. */
export const requestInventoryBadgesIfEmpty = (send: Send) => {
    const { badgeCodes, badgesRequested, setBadgesRequested } = inventoryStore.getState();

    if (badgeCodes.length || badgesRequested) return;

    setBadgesRequested();
    send(new GetBadgesComposer({}));
};

/**
 * Asks unless a whole list has arrived. A badge received before then is in the model but is not the
 * list, so it does not stop the request; the full list replaces the model.
 */
export const checkInventoryBadgesInitialization = (send: Send) => {
    if (inventoryStore.getState().badgesInitialized) return;

    send(new GetBadgesComposer({}));
};

/** The worn badges, in the order worn. */
export const saveInventoryBadgeSelection = (send: Send) => send(new SetActivatedBadgesComposer({ badgeCodes: inventoryStore.getState().wornBadgeCodes }));

/** Puts one on or takes it off, then tells the server. */
export const toggleInventoryBadgeWearing = (send: Send, code: string) => {
    const { toggleBadgeWearing } = inventoryStore.getState();

    toggleBadgeWearing(code);
    saveInventoryBadgeSelection(send);
};
