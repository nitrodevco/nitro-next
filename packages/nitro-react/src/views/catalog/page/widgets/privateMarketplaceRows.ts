/**
 * What build 128's private offer list (`_unmatched/UnknownClass_7924a9`) works out each time it
 * renders, apart from its window: which offers it lists and in what order (`render`'s `price_sort`
 * and search), what each row says (`render`, with `L9e` and `r4`), what a row's button says and does,
 * and the status line (`statusText`). `CatalogMarketPlacePrivateWidgetView` draws them; the list's
 * requests and state are `catalogMarketplaceCommands`'.
 */
import type { IFurnitureData } from '@nitrodevco/nitro-api';
import type { IPrivateMarketplaceOffer } from '@nitrodevco/nitro-packets';

import { createPrivateMarketplaceOfferData, getMarketplaceDescriptionLocalizationKey, getMarketplaceNameLocalizationKey, MARKETPLACE_OFFER_STATUS_ONGOING, MARKETPLACE_OFFER_STATUS_SOLD, MarketplaceOfferData, PrivateMarketplaceDirection } from '#base/utils/marketplace';

/** `useTranslation`'s function: the hotel's text of a key, `defaultValue` without one, `replacements` filled. */
type Translate = (key: string, defaultValue?: string, replacements?: Record<string, string>) => string;

/** The two ways build 128's list reads a text. */
export interface PrivateMarketplaceTexts {
    /** `text(key, fallback)`: the hotel's text, `fallback` when it has none or answers with the key itself. */
    text: (key: string, fallback: string) => string;
    /** `r4(localization, key, fallback, name, value)`: the hotel's text with `%name%` filled, else `fallback` with it filled. */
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

/** `price_sort`'s third entry, "Least expensive": the cheapest first. Its second, and any other above 0, puts the dearest first. */
const PRICE_SORT_CHEAPEST = 2;

/** One row `render` adds: the offer, and what the row says of it. */
export interface PrivateMarketplaceRow {
    offer: IPrivateMarketplaceOffer;
    /** The offer as a `MarketPlaceOfferData`, one of it on offer: its icon, overlays and usage state. */
    data: MarketplaceOfferData;
    /** `item_name`: the furni's name, `catalog.marketplace.private.unknown_furni` without one. */
    name: string;
    /** `item_desc`: "Offered to:" (sent list) or "Offered by:" (received list), then the other user's name. */
    description: string;
    /** `item_price`, in credits. */
    price: string;
    /** `offer_count`: an open offer's time left (`L9e`); `undefined` hides it. */
    timeLeft: string | undefined;
}

/**
 * `L9e`: the time left, at least a minute, as `friendlytime.minutes` behind `friendlytime.hours` when
 * there are whole hours, in `catalog.marketplace.offer.time_left`.
 */
const formatTimeLeft = (timeLeftMinutes: number, texts: PrivateMarketplaceTexts) => {
    const minutes = Math.max(1, timeLeftMinutes);
    const hours = Math.floor(minutes / 60);
    const minutesText = texts.textWith('friendlytime.minutes', '%amount% min', 'amount', String(minutes % 60));
    const time = (hours > 0) ? `${texts.textWith('friendlytime.hours', '%amount% h', 'amount', String(hours))} ${minutesText}` : minutesText;

    return texts.textWith('catalog.marketplace.offer.time_left', 'Time left: %time%', 'time', time);
};

/**
 * `render`'s rows. The received list is put in `price_sort`'s order first - for an entry above 0, by
 * price, the cheapest first for the third and the dearest for any other; the sent list keeps the
 * server's. With a search (`query`, already trimmed and in lower case), an offer is listed only when
 * "<name> <description> <other user>" holds it in any case: the furni's name as the row shows it, its
 * description text, and the other user's name as the row shows it - a friend's, else
 * `catalog.marketplace.private.unknown_habbo`.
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

/** What a row's `buy_button` does: buy its offer (received list), take it back (sent list), or nothing. */
export type PrivateMarketplaceButtonAction = 'buy' | 'take_back' | undefined;

/**
 * `render`'s `buy_button`: an open offer's `buy` in the received list and `catalog.marketplace.offer.pick`
 * in the sent one, disabled while its request - or, in the sent list, the recall of every offer - waits
 * for its answer (`pending`); a sold offer's `shop.marketplace.own.offers.category.sold` and any other's
 * `.expired`, disabled.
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

/** `statusText(count)`: the list could not be loaded, is being asked for, shows `count` rows, or none. */
export const getPrivateMarketplaceStatusText = (loadFailed: boolean, offers: readonly IPrivateMarketplaceOffer[] | undefined, count: number, texts: PrivateMarketplaceTexts) => {
    if (loadFailed) return texts.text('catalog.marketplace.private.load_failed', 'Could not load offers. Try Refresh.');
    if (!offers) return texts.text('generic.loading', 'Loading…');

    return (count > 0) ? texts.textWith('catalog.marketplace.items_found', 'Found %count% items', 'count', String(count)) : texts.text('catalog.marketplace.no_items', 'No items found');
};
