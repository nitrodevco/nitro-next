/**
 * What the private offer list shows: which offers and in what order, what each row and its button
 * say, and the status line.
 */
import type { IFurnitureData } from '@nitrodevco/nitro-api';
import type { IPrivateMarketplaceOffer } from '@nitrodevco/nitro-packets';

import { createPrivateMarketplaceOfferData, getMarketplaceDescriptionLocalizationKey, getMarketplaceNameLocalizationKey, MARKETPLACE_OFFER_STATUS_ONGOING, MARKETPLACE_OFFER_STATUS_SOLD, MarketplaceOfferData, PrivateMarketplaceDirection } from '#base/utils/marketplace';

type Translate = (key: string, defaultValue?: string, replacements?: Record<string, string>) => string;

/** The two ways the list reads a text. */
export interface PrivateMarketplaceTexts {
    /** The hotel's text, or `fallback` when it has none or answers with the key itself. */
    text: (key: string, fallback: string) => string;
    /** The hotel's text with `%name%` filled, else `fallback` with it filled. */
    textWith: (key: string, fallback: string, name: string, value: string) => string;
}

export const createPrivateMarketplaceTexts = (t: Translate): PrivateMarketplaceTexts => ({
    text: (key, fallback) => {
        const value = t(key, fallback);

        return (value && (value !== key)) ? value : fallback;
    },
    textWith: (key, fallback, name, value) => {
        const raw = t(key, '');

        return (raw && (raw !== key)) ? t(key, '', { [name]: value }) : fallback.replaceAll(`%${name}%`, () => value);
    },
});

/** The third `price_sort` entry, cheapest first. Any other entry above 0 puts the dearest first. */
const PRICE_SORT_CHEAPEST = 2;

/** One row: the offer and what the row says of it. */
export interface PrivateMarketplaceRow {
    offer: IPrivateMarketplaceOffer;
    /** The offer as a `MarketplaceOfferData`, one of it on offer. */
    data: MarketplaceOfferData;
    /** `item_name`: the furni's name, `catalog.marketplace.private.unknown_furni` without one. */
    name: string;
    /** "Offered to:" or "Offered by:", then the other user's name. */
    description: string;
    /** In credits. */
    price: string;
    /** An open offer's time left; `undefined` hides it. */
    timeLeft: string | undefined;
}

/** The time left, at least a minute, in hours and minutes. */
const formatTimeLeft = (timeLeftMinutes: number, texts: PrivateMarketplaceTexts) => {
    const minutes = Math.max(1, timeLeftMinutes);
    const hours = Math.floor(minutes / 60);
    const minutesText = texts.textWith('friendlytime.minutes', '%amount% min', 'amount', String(minutes % 60));
    const time = (hours > 0) ? `${texts.textWith('friendlytime.hours', '%amount% h', 'amount', String(hours))} ${minutesText}` : minutesText;

    return texts.textWith('catalog.marketplace.offer.time_left', 'Time left: %time%', 'time', time);
};

/**
 * The received list is sorted by `price_sort` (an entry above 0); the sent list keeps the server's
 * order. A search (`query`, already trimmed and lower case) matches the furni's name, the
 * description and the other user's name, as the row shows them.
 */
export const getPrivateMarketplaceRows = (offers: readonly IPrivateMarketplaceOffer[], direction: PrivateMarketplaceDirection, query: string, sortSelection: number, friends: Readonly<Record<number, { name: string }>>, wallItems: Record<number, IFurnitureData>, texts: PrivateMarketplaceTexts): PrivateMarketplaceRow[] => {
    const sent = (direction === 'sent');
    let ordered = offers;

    if (!sent && (sortSelection > 0)) {
        const cheapest = (sortSelection === PRICE_SORT_CHEAPEST);

        ordered = [ ...offers ].sort((a, b) => (cheapest ? (a.price - b.price) : (b.price - a.price)));
    }

    const rows: PrivateMarketplaceRow[] = [];

    for (const offer of ordered) {
        const data = createPrivateMarketplaceOfferData(offer);
        const name = texts.text(getMarketplaceNameLocalizationKey(data, wallItems), '') || texts.textWith('catalog.marketplace.private.unknown_furni', 'Furniture #%id%', 'id', String(offer.furniId));
        const userId = sent ? offer.recipientUserId : offer.sellerUserId;
        const userName = friends[userId]?.name ?? texts.textWith('catalog.marketplace.private.unknown_habbo', 'Habbo #%id%', 'id', String(userId));

        if (query !== '') {
            const description = texts.text(getMarketplaceDescriptionLocalizationKey(data, wallItems), '');

            if (!`${name} ${description} ${userName}`.toLowerCase().includes(query)) continue;
        }

        const label = sent ? texts.text('shop.marketplace.offered_to.label', 'Offered to:') : texts.text('shop.marketplace.offered_by.label', 'Offered by:');

        rows.push({
            offer,
            data,
            name,
            description: `${label} ${userName}`,
            price: texts.textWith('catalog.marketplace.offer.price_own_item', 'Price: %price% Credits', 'price', String(offer.price)),
            timeLeft: (offer.status === MARKETPLACE_OFFER_STATUS_ONGOING) ? formatTimeLeft(offer.timeLeftMinutes, texts) : undefined,
        });
    }

    return rows;
};

/** Buy (received list), take back (sent list) or nothing. */
export type PrivateMarketplaceButtonAction = 'buy' | 'take_back' | undefined;

/**
 * An open offer's button is disabled while its request, or in the sent list the recall of every
 * offer, waits for its answer. A sold or expired offer gets a disabled label.
 */
export const getPrivateMarketplaceButton = (offer: IPrivateMarketplaceOffer, direction: PrivateMarketplaceDirection, pending: boolean, texts: PrivateMarketplaceTexts): { caption: string; disabled: boolean; action: PrivateMarketplaceButtonAction } => {
    if (offer.status === MARKETPLACE_OFFER_STATUS_ONGOING) {
        return (direction === 'sent')
            ? { caption: texts.text('catalog.marketplace.offer.pick', 'Take back'), disabled: pending, action: 'take_back' }
            : { caption: texts.text('buy', 'Buy'), disabled: pending, action: 'buy' };
    }

    return {
        caption: (offer.status === MARKETPLACE_OFFER_STATUS_SOLD) ? texts.text('shop.marketplace.own.offers.category.sold', 'Sold') : texts.text('shop.marketplace.own.offers.category.expired', 'Expired'),
        disabled: true,
        action: undefined,
    };
};

/** The status line: load failed, loading, the row count, or none. */
export const getPrivateMarketplaceStatusText = (loadFailed: boolean, offers: readonly IPrivateMarketplaceOffer[] | undefined, count: number, texts: PrivateMarketplaceTexts) => {
    if (loadFailed) return texts.text('catalog.marketplace.private.load_failed', 'Could not load offers. Try Refresh.');
    if (!offers) return texts.text('generic.loading', 'Loading…');

    return (count > 0) ? texts.textWith('catalog.marketplace.items_found', 'Found %count% items', 'count', String(count)) : texts.text('catalog.marketplace.no_items', 'No items found');
};
