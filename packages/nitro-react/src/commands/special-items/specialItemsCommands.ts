/**
 * The special items display (`SpecialItemsController`), for a `special_items_display/<key>` link and
 * its free claim button.
 *
 * The set comes from the hotel's config:
 * - `special_items.<key>.items` is `<itemKey>,<type>,<furni class name>` entries joined by `;`; only
 *   the `furni` type is parsed, and only a furni the furnidata knows is kept.
 * - `special_items.<key>.free_claim` names a product the server can hand out once.
 *
 * The server this client talks to answers neither claim packet yet, so a set with a free claim stays
 * fetching with the claim button disabled, as Flash's would.
 */
import { ClaimProductComposer, HasClaimedProductComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { SPECIAL_ITEM_TYPE_FURNI, SPECIAL_ITEMS_CLAIM_STATE_BROWSING, SPECIAL_ITEMS_CLAIM_STATE_CLAIMABLE, SPECIAL_ITEMS_CLAIM_STATE_FETCHING, SPECIAL_ITEMS_CLAIM_STATE_NOT_APPLICABLE, SpecialItem, specialItemsStore } from '#base/context/special-items';
import { configString, systemStore } from '#base/context/system';

/** The set's valid items, numbered in the order they are kept. */
const parseSpecialItems = (key: string): SpecialItem[] => {
    const { floorItems, getLocalizationValue } = systemStore.getState();
    const furniByName = new Map(Object.values(floorItems).map(furni => [ furni.fullName, furni ]));
    const items: SpecialItem[] = [];

    for (const entry of configString(`special_items.${key}.items`).split(';')) {
        const [ itemKey, itemType, furniName ] = entry.split(',').slice(0, 3);

        if (itemType !== SPECIAL_ITEM_TYPE_FURNI) continue;

        const furni = furniByName.get(furniName);

        if (!furni) continue;

        // The hotel's title, else the furni's own name.
        const title = getLocalizationValue(`special_items.${key}.body.${itemKey}.title`, '');

        items.push({
            index: items.length,
            itemKey,
            name: title.length ? title : furni.localizedName,
            description: getLocalizationValue(`special_items.${key}.body.${itemKey}.desc`, ''),
            furniTypeId: furni.id,
            className: furni.className,
            colorIndex: furni.colorIndex,
        });
    }

    return items;
};

/**
 * Parses the set and, when it has any item, asks whether its free claim was taken and shows the
 * display. A set with no valid item opens nothing.
 */
export const openSpecialItemsDisplay = (send: Send, key: string) => {
    const items = parseSpecialItems(key);

    if (!items.length) return;

    const freeClaim = configString(`special_items.${key}.free_claim`);
    const { setSpecialItems, displaySpecialItems } = specialItemsStore.getState();

    setSpecialItems(key, items, freeClaim, freeClaim.length ? SPECIAL_ITEMS_CLAIM_STATE_FETCHING : SPECIAL_ITEMS_CLAIM_STATE_NOT_APPLICABLE);

    if (freeClaim.length) send(new HasClaimedProductComposer({ claimId: freeClaim }));

    displaySpecialItems();
    systemStore.getState().showWindow('special_items_display');
};

/** Only a claimable or browsing claim is sent. */
export const claimSpecialItems = (send: Send) => {
    const { freeClaim, claimState, setClaimed } = specialItemsStore.getState();

    if (!freeClaim.length) return;

    if ((claimState !== SPECIAL_ITEMS_CLAIM_STATE_CLAIMABLE) && (claimState !== SPECIAL_ITEMS_CLAIM_STATE_BROWSING)) return;

    send(new ClaimProductComposer({ claimId: freeClaim }));
    setClaimed();
};
