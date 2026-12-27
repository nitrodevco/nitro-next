/** Who the `offer_recipient` menu of `make_marketplace_offer_xml` lists for what `recipient_search` holds. */
import type { MarketplaceRecipient } from '#base/utils/marketplace';

/** The most friends the menu lists. */
export const MARKETPLACE_RECIPIENTS_SHOWN = 6;

/**
 * The friends, by name, whose name holds the trimmed search in any case, an exact match first, at
 * most six. While the search is empty the public offer (`null`) leads them.
 */
export const filterMarketplaceRecipients = (friends: readonly MarketplaceRecipient[], search: string): (MarketplaceRecipient | null)[] => {
    const query = search.trim().toLowerCase();
    const matches = friends.filter(friend => friend.name.toLowerCase().includes(query));
    const exact = matches.find(friend => friend.name.toLowerCase() === query);
    const shown = (exact ? [ exact, ...matches.filter(friend => friend.id !== exact.id) ] : matches).slice(0, MARKETPLACE_RECIPIENTS_SHOWN);

    return query ? shown : [ null, ...shown ];
};
