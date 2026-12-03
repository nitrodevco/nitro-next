/**
 * Build 128's `MarketplaceView.unk_0a64172`: who the `offer_recipient` menu of
 * `make_marketplace_offer_xml` lists for what `recipient_search` holds. `InventoryMakeMarketplaceOfferView`
 * draws it.
 */
import type { MarketplaceRecipient } from '#base/utils/marketplace';

/** `MarketplaceView.unk_24806f`: the most friends the menu lists. */
export const MARKETPLACE_RECIPIENTS_SHOWN = 6;

/**
 * `unk_0a64172`'s `local7`: the friends - by name, as the window opened - whose name holds the search,
 * trimmed and in any case; one whose name is the search first; at most six. While the search is
 * empty, the public offer (`null`) leads them.
 */
export const filterMarketplaceRecipients = (friends: readonly MarketplaceRecipient[], search: string): (MarketplaceRecipient | null)[] => {
    const query = search.trim().toLowerCase();
    const matches = friends.filter(friend => friend.name.toLowerCase().includes(query));
    const exact = matches.find(friend => friend.name.toLowerCase() === query);
    const shown = (exact ? [ exact, ...matches.filter(friend => friend.id !== exact.id) ] : matches).slice(0, MARKETPLACE_RECIPIENTS_SHOWN);

    return query ? shown : [ null, ...shown ];
};
