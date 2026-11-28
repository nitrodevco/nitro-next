/**
 * The marketplace's data and the pure parts of its logic, shared by the catalogue's side
 * (`catalog/marketplace/MarketPlaceLogic`, the two marketplace page widgets and
 * `MarketplaceConfirmationDialog`) and the inventory's (`inventory/marketplace/MarketplaceModel`
 * and `MarketplaceView`).
 *
 * - `MarketplaceOfferData` is Flash's `MarketPlaceOfferData`, immutable here: where Flash writes
 *   `offerId`, `price` or `offerCount` of a held offer (`MarketPlaceLogic.onBuyResult`, result 3),
 *   the port replaces the object. `image` / `imageCallback` are not kept - the views draw the
 *   furni icon from the room engine by type id.
 * - `MarketplaceItemStats` is `catalog/marketplace/§_-xH§`, which both `HabboCatalog` and the
 *   inventory's `IncomingMessages` build from `MarketplaceItemStatsEvent`.
 * - The constant tables are `§_-u1f§` (an offer's status), `§_-z1j§` (the own offers' categories)
 *   and `MarketPlaceOfferData`'s two furni types, under Flash's names where they have one.
 * - Build 116's additions: the emerald offer type, the search's offer source, the public price line,
 *   the private marketplace's two pages in the catalogue index (`CatalogNavigator`) and what its
 *   list (`UnknownClass_7924a9`) shows of an offer, and the recipients of an offer made from the
 *   inventory (`MarketplaceView.showOffer`).
 */
import { ICatalogNode, IFurnitureData, IObjectData } from '@nitrodevco/nitro-api';
import { IMarketPlaceOffersOffer, IPrivateMarketplaceOffer } from '@nitrodevco/nitro-packets';

/** `MarketPlaceOfferData.§_-Y1s§` / `§_-c2Y§`: a floor item and a wall item. */
export const MARKETPLACE_FURNI_TYPE_FLOOR = 1;
export const MARKETPLACE_FURNI_TYPE_WALL = 2;
/**
 * Build 116's `MarketPlaceOffersParser.unk_c9f365`: an emerald (NFT) offer, which keeps its type
 * (`MarketPlaceOfferData.isNft`). Only the public price line tells it apart here: the emerald
 * buying, item stats and icons by furni kind are not ported (docs/feature-gaps.md).
 */
export const MARKETPLACE_FURNI_TYPE_NFT = 5;

/** Build 116's `UnknownClass_7fc0cb`: the search's offer source - every offer, collectibles, furni. */
export const MARKETPLACE_OFFER_SOURCE_ALL = 0;
export const MARKETPLACE_OFFER_SOURCE_COLLECTIBLES = 1;
export const MARKETPLACE_OFFER_SOURCE_FURNI = 2;

/**
 * `MarketPlaceCatalogWidget.unk_b01b95`: the `offer_source_dropmenu`'s entries in their wire order -
 * English in build 116 too, not texts of the hotel's.
 */
export const MARKETPLACE_OFFER_SOURCE_OPTIONS: readonly string[] = [ 'All', 'Collectibles', 'Furni' ];

/** `§_-u1f§`: an offer's status - `ONGOING` (and its twin `§_-N2W§`), `SOLD`, `EXPIRED`. */
export const MARKETPLACE_OFFER_STATUS_ONGOING = 1;
export const MARKETPLACE_OFFER_STATUS_SOLD = 2;
export const MARKETPLACE_OFFER_STATUS_EXPIRED = 3;

/** `§_-z1j§`: the own offers' categories - `OPEN`, `SOLD`, `EXPIRED`. */
export const MARKETPLACE_OWN_CATEGORY_OPEN = 1;
export const MARKETPLACE_OWN_CATEGORY_SOLD = 2;
export const MARKETPLACE_OWN_CATEGORY_EXPIRED = 3;

/** `§_-z1j§.isClearable`: only sold and expired offers can be marked seen. */
export const isMarketplaceOwnCategoryClearable = (category: number) => ((category === MARKETPLACE_OWN_CATEGORY_SOLD) || (category === MARKETPLACE_OWN_CATEGORY_EXPIRED));

/** `MarketPlaceLogic.PURCHASE_CONFIRM_TYPE_NORMAL` / `_HIGHER` / `§_-zA§`: which header the purchase confirmation shows. */
export const MARKETPLACE_PURCHASE_CONFIRM_TYPE_NORMAL = 1;
export const MARKETPLACE_PURCHASE_CONFIRM_TYPE_HIGHER = 2;
export const MARKETPLACE_PURCHASE_CONFIRM_TYPE_3 = 3;

/** `MarketplaceMakeOfferResult`'s success. */
export const MARKETPLACE_MAKE_OFFER_RESULT_OK = 1;

/** `MarketPlaceLogic.resolveStatsRequestCategory`'s answers: a floor item, a wall item, a limited item. */
export const MARKETPLACE_STATS_CATEGORY_FLOOR = 1;
export const MARKETPLACE_STATS_CATEGORY_WALL = 2;
export const MARKETPLACE_STATS_CATEGORY_UNIQUE = 3;

/** `MarketPlaceOfferData`. */
export interface MarketplaceOfferData {
    offerId: number;
    furniId: number;
    furniType: number;
    extraData: string;
    stuffData: IObjectData | undefined;
    price: number;
    status: number;
    averagePrice: number;
    /** -1 for an own offer, which the server sends no count for. */
    offerCount: number;
    isUsable: boolean;
    isUsed: boolean;
    timeLeftMinutes: number;
    /** When a sold or expired own offer changed status (ms since the epoch); NaN otherwise. */
    statusTime: number;
}

/** `catalog/marketplace/§_-xH§`. */
export interface MarketplaceItemStats {
    averagePrice: number;
    offerCount: number;
    historyLength: number;
    dayOffsets: readonly number[];
    averagePrices: readonly number[];
    soldAmounts: readonly number[];
    furniTypeId: number;
    furniCategoryId: number;
    lowestCurrentPrice: number;
    suggestedPrice: number;
}

/**
 * `new MarketPlaceOfferData(...)` as `MarketPlaceLogic.onOffers` (`own` false) and `onOwnOffers`
 * (`own` true) build it: an own offer has no offer count and no usage state, but its status time.
 */
export const createMarketplaceOfferData = (offer: IMarketPlaceOffersOffer, own: boolean): MarketplaceOfferData => ({
    offerId: offer.offerId,
    furniId: offer.furniId,
    furniType: offer.furniType,
    extraData: offer.extraData,
    stuffData: offer.stuffData,
    price: offer.price,
    status: offer.status,
    averagePrice: offer.averagePrice,
    offerCount: own ? -1 : offer.offerCount,
    isUsable: own ? false : (offer.isUsable ?? false),
    isUsed: own ? false : (offer.isUsed ?? false),
    timeLeftMinutes: offer.timeLeftMinutes,
    statusTime: own ? (offer.statusTime ?? NaN) : NaN,
});

/** A text through the hotel's, with build 116's English for it when the hotel has none - `t(key, fallback)`. */
export type MarketplaceLocalize = (key: string, fallback: string) => string;

/** `MarketPlaceOfferData.isNft`. */
export const isMarketplaceNftOffer = (offer: MarketplaceOfferData) => (offer.furniType === MARKETPLACE_FURNI_TYPE_NFT);

/** `onWidgetEvent`'s `offer_source_dropmenu`: collectibles and furni are themselves, any other entry every offer. */
export const resolveMarketplaceOfferSource = (selection: number) => (((selection === MARKETPLACE_OFFER_SOURCE_COLLECTIBLES) || (selection === MARKETPLACE_OFFER_SOURCE_FURNI)) ? selection : MARKETPLACE_OFFER_SOURCE_ALL);

/**
 * Build 116's `MarketPlaceCatalogWidget.addListItem`: a public offer's price line, now
 * `catalog.marketplace.offer.price_public_item.currency` for every offer, its currency `Emeralds`
 * for an emerald offer and `Credits` for any other - " - " for no average.
 */
export const getMarketplacePublicPriceText = (offer: MarketplaceOfferData, localize: MarketplaceLocalize): string => {
    const currency = isMarketplaceNftOffer(offer) ? localize('catalog.marketplace.offer.emeralds', 'Emeralds') : localize('catalog.marketplace.offer.credits', 'Credits');

    return localize('catalog.marketplace.offer.price_public_item.currency', 'Price: %price% %currency% (Average: %average%)')
        .replace('%price%', String(offer.price))
        .replace('%average%', (offer.averagePrice !== 0) ? String(offer.averagePrice) : ' - ')
        .replace('%currency%', currency);
};

/** `MarketPlaceOfferData.isUniqueLimitedItem`. */
export const isMarketplaceUniqueLimitedItem = (offer: MarketplaceOfferData) => ((offer.stuffData?.uniqueNumber ?? 0) > 0);

/** `MarketPlaceLogic.isPosterItem`: a wall item whose class is `poster`, with its poster id as the extra data. */
export const isMarketplacePosterItem = (offer: MarketplaceOfferData, wallItems: Record<number, IFurnitureData>) => ((offer.furniType === MARKETPLACE_FURNI_TYPE_WALL) && (offer.extraData !== undefined) && (wallItems[offer.furniId]?.className === 'poster'));

/** `MarketPlaceLogic.getNameLocalizationKey`: a poster's `poster_<id>_name`, else `roomItem.name.<id>` / `wallItem.name.<id>`, '' for neither type. */
export const getMarketplaceNameLocalizationKey = (offer: MarketplaceOfferData, wallItems: Record<number, IFurnitureData>): string => {
    if (isMarketplacePosterItem(offer, wallItems)) return `poster_${offer.extraData}_name`;
    if (offer.furniType === MARKETPLACE_FURNI_TYPE_FLOOR) return `roomItem.name.${offer.furniId}`;
    if (offer.furniType === MARKETPLACE_FURNI_TYPE_WALL) return `wallItem.name.${offer.furniId}`;

    return '';
};

/** `MarketPlaceLogic.getDescriptionLocalizationKey`: as the name, with `_desc` / `.desc.`. */
export const getMarketplaceDescriptionLocalizationKey = (offer: MarketplaceOfferData, wallItems: Record<number, IFurnitureData>): string => {
    if (isMarketplacePosterItem(offer, wallItems)) return `poster_${offer.extraData}_desc`;
    if (offer.furniType === MARKETPLACE_FURNI_TYPE_FLOOR) return `roomItem.desc.${offer.furniId}`;
    if (offer.furniType === MARKETPLACE_FURNI_TYPE_WALL) return `wallItem.desc.${offer.furniId}`;

    return '';
};

/**
 * The texts the widgets set as `"${" + getNameLocalizationKey(offer) + "}"` and the description's
 * likewise - the localizations `FurnitureDataParser` registers from the furni data, or a poster's.
 */
export const getMarketplaceOfferTexts = (offer: MarketplaceOfferData, wallItems: Record<number, IFurnitureData>, t: (key: string, defaultValue?: string) => string): { name: string; description: string } => {
    const nameKey = getMarketplaceNameLocalizationKey(offer, wallItems);
    const descriptionKey = getMarketplaceDescriptionLocalizationKey(offer, wallItems);

    return { name: nameKey ? t(nameKey, '') : '', description: descriptionKey ? t(descriptionKey, '') : '' };
};

/** `MarketPlaceLogic.resolveStatsRequestCategory`. */
export const resolveMarketplaceStatsCategory = (offer: MarketplaceOfferData) => {
    if (isMarketplaceUniqueLimitedItem(offer)) return MARKETPLACE_STATS_CATEGORY_UNIQUE;

    return (offer.furniType === MARKETPLACE_FURNI_TYPE_WALL) ? MARKETPLACE_STATS_CATEGORY_WALL : MARKETPLACE_STATS_CATEGORY_FLOOR;
};

/**
 * `MarketplaceView.calculateFinalPrice`: what the seller gets for an asking price - the selling
 * fee plus a tax that grows with the price up to half of it at `halfTaxLimit`, rounded to three
 * places, then up.
 */
export const calculateMarketplaceFinalPrice = (price: number, sellingFeePercentage: number, halfTaxLimit: number): number => {
    const tax = Math.ceil(Math.round(1000 * (price * ((sellingFeePercentage / 100) + ((0.5 * price) / halfTaxLimit)))) / 1000);

    return price - tax;
};

/** `new Date(statusTime).toLocaleString()` - `MarketPlaceOwnItemsCatalogWidget.formatStatusTime`. */
export const formatMarketplaceStatusTime = (statusTime: number) => new Date(statusTime).toLocaleString();

/** `MarketplaceItemStatsEvent` read into `§_-xH§`. */
export const createMarketplaceItemStats = (data: MarketplaceItemStats): MarketplaceItemStats => ({
    averagePrice: data.averagePrice,
    offerCount: data.offerCount,
    historyLength: data.historyLength,
    dayOffsets: data.dayOffsets.slice(),
    averagePrices: data.averagePrices.slice(),
    soldAmounts: data.soldAmounts.slice(),
    furniTypeId: data.furniTypeId,
    furniCategoryId: data.furniCategoryId,
    lowestCurrentPrice: data.lowestCurrentPrice,
    suggestedPrice: data.suggestedPrice,
});

/** Build 116's private offer lists (`UnknownClass_7924a9._direction`): the offers made to the user, or by them. */
export type PrivateMarketplaceDirection = 'received' | 'sent';

/** One of build 116's private marketplace pages (`_unmatched/m3.js`'s `xze`): a page the client makes itself. */
export interface PrivateMarketplacePage {
    pageId: number;
    pageName: string;
    direction: PrivateMarketplaceDirection;
    /** Its title's text, and build 116's English for it. */
    localizationKey: string;
    title: string;
}

/** `xze`: "Private for me" and "My private offers", under page ids the server never uses. */
export const PRIVATE_MARKETPLACE_PAGES: readonly PrivateMarketplacePage[] = [
    { pageId: -2, pageName: 'marketplace_private_for_me', direction: 'received', localizationKey: 'shop.marketplace.private.offers', title: 'Private for me' },
    { pageId: -3, pageName: 'marketplace_my_private_offers', direction: 'sent', localizationKey: 'shop.marketplace.my.private.offers', title: 'My private offers' },
];

/** The layout `HabboCatalog.loadCatalogPage` shows a private page on, without asking the server for it. */
export const PRIVATE_MARKETPLACE_LAYOUT = 'marketplace_private';

/** The page whose children the private pages join, and its sales page - `martketplace_my_sales` is the client's own typo, matched too. */
const MARKETPLACE_OFFERS_PAGE = 'marketplace_offers';
const MARKETPLACE_MY_SALES_PAGES = [ 'martketplace_my_sales', 'marketplace_my_sales' ];

/** `m3`: the private page a page id is, if it is one. */
export const getPrivateMarketplacePage = (pageId: number): PrivateMarketplacePage | undefined => PRIVATE_MARKETPLACE_PAGES.find(page => page.pageId === pageId);

/** Whether `m3` knows the page id: build 116's `CatalogNavigator` opens and searches a private page as it does one of the server's. */
export const isPrivateMarketplacePageId = (pageId: number) => (getPrivateMarketplacePage(pageId) !== undefined);

/**
 * `CatalogNavigator.unk_3bfa1a`: depth first over the visible nodes, the first that has a visible
 * `marketplace_offers` child - where `buildIndexNode` puts the private pages. Only the normal
 * catalogue looks for it.
 */
export const findPrivateMarketplaceParent = (node: ICatalogNode): ICatalogNode | undefined => {
    if (node.visible && node.children.some(child => child.visible && (child.pageName === MARKETPLACE_OFFERS_PAGE))) return node;

    for (const child of node.children) {
        if (!child.visible) continue;

        const found = findPrivateMarketplaceParent(child);

        if (found) return found;
    }

    return undefined;
};

/**
 * `CatalogNavigator.unk_f1d845`: that node's children with the private pages in them - where
 * `marketplace_offers` or the sales page stood first, the offers, "Private for me", the sales page
 * when there is one, then "My private offers". Each is titled by its text (its English without
 * one) and shows the offers page's icon, "My private offers" the sales page's when there is one.
 */
export const withPrivateMarketplacePages = (node: ICatalogNode, localize: MarketplaceLocalize): ICatalogNode[] => {
    const offers = node.children.find(child => child.visible && (child.pageName === MARKETPLACE_OFFERS_PAGE));

    if (!offers) return node.children;

    const mySales = node.children.find(child => child.visible && MARKETPLACE_MY_SALES_PAGES.includes(child.pageName));
    const [ forMe, mine ] = PRIVATE_MARKETPLACE_PAGES.map((page): ICatalogNode => ({
        depth: 0,
        parent: undefined,
        visible: true,
        icon: (page.direction === 'sent') ? (mySales?.icon ?? offers.icon) : offers.icon,
        pageId: page.pageId,
        pageName: page.pageName,
        localization: localize(page.localizationKey, page.title),
        offerIds: [],
        children: [],
    }));
    const at = node.children.findIndex(child => (child === offers) || (child === mySales));
    const children = node.children.filter(child => (child !== offers) && (child !== mySales));

    children.splice(at, 0, offers, forMe, ...(mySales ? [ mySales ] : []), mine);

    return children;
};

/** `UnknownClass_7924a9.render`'s `new MarketPlaceOfferData(...)`: a private offer as a marketplace offer, one of it on offer. */
export const createPrivateMarketplaceOfferData = (offer: IPrivateMarketplaceOffer): MarketplaceOfferData => ({
    offerId: offer.offerId,
    furniId: offer.furniId,
    furniType: offer.furniType,
    extraData: offer.extraData,
    stuffData: offer.stuffData,
    price: offer.price,
    status: offer.status,
    averagePrice: offer.averagePrice,
    offerCount: 1,
    isUsable: offer.isUsable,
    isUsed: offer.isUsed,
    timeLeftMinutes: offer.timeLeftMinutes,
    statusTime: NaN,
});

/** What `render` writes into a private offer's row. */
export interface PrivateMarketplaceRowTexts {
    /** `item_name`: the furni's name, `Furniture #<id>` without one. */
    name: string;
    /** `item_desc`: who the offer is to (sent list) or from (received list) - the friend's name, else `Habbo #<id>`. */
    description: string;
    /** `item_price`: in credits. */
    price: string;
}

export const getPrivateMarketplaceRowTexts = (offer: IPrivateMarketplaceOffer, direction: PrivateMarketplaceDirection, friends: Readonly<Record<number, { name: string }>>, wallItems: Record<number, IFurnitureData>, localize: MarketplaceLocalize): PrivateMarketplaceRowTexts => {
    const sent = (direction === 'sent');
    const userId = sent ? offer.recipientUserId : offer.sellerUserId;
    const userName = friends[userId]?.name ?? `Habbo #${userId}`;
    const nameKey = getMarketplaceNameLocalizationKey(createPrivateMarketplaceOfferData(offer), wallItems);

    return {
        name: localize(nameKey, `Furniture #${offer.furniId}`),
        description: (sent ? localize('shop.marketplace.private.offer.recipient', 'To %name%') : localize('shop.marketplace.private.offer.sender', 'From %name%')).replace('%name%', userName),
        price: localize('catalog.marketplace.offer.price_own_item', 'Price: %price% Credits').replace('%price%', String(offer.price)),
    };
};

/** What a private offer's `buy_button` does: buy it (received list), take it back (sent list), or nothing. */
export type PrivateMarketplaceRowAction = 'buy' | 'take_back' | undefined;

/**
 * `render`'s `buy_button`: an open offer's `Buy` in the received list and `Take back` in the sent
 * one, disabled while a request for it is out; a sold offer's `Sold` and any other's `Expired`,
 * disabled.
 */
export const getPrivateMarketplaceRowButton = (offer: IPrivateMarketplaceOffer, direction: PrivateMarketplaceDirection, pending: readonly number[], localize: MarketplaceLocalize): { caption: string; disabled: boolean; action: PrivateMarketplaceRowAction } => {
    if (offer.status === MARKETPLACE_OFFER_STATUS_ONGOING) {
        return (direction === 'sent')
            ? { caption: localize('catalog.marketplace.redeem', 'Take back'), disabled: pending.includes(offer.offerId), action: 'take_back' }
            : { caption: localize('buy', 'Buy'), disabled: pending.includes(offer.offerId), action: 'buy' };
    }

    return {
        caption: (offer.status === MARKETPLACE_OFFER_STATUS_SOLD) ? localize('catalog.marketplace.offer.sold', 'Sold') : localize('catalog.marketplace.offer.expired', 'Expired'),
        disabled: true,
        action: undefined,
    };
};

/**
 * `render`'s `status` and `offers`: the status shows while no offer does - the load failed, it is
 * loading, or the list is empty - and the list while one does.
 */
export const getPrivateMarketplaceStatus = (offers: readonly unknown[] | undefined, loadFailed: boolean, localize: MarketplaceLocalize): { statusVisible: boolean; statusText: string; listVisible: boolean } => {
    let statusText: string;

    if (loadFailed) statusText = localize('catalog.marketplace.private.load_failed', 'Could not load offers. Try Refresh.');
    else if (!offers) statusText = localize('generic.loading', 'Loading…');
    else statusText = localize('catalog.marketplace.no_items', 'No offers.');

    return { statusVisible: !offers?.length, statusText, listVisible: !!offers?.length };
};

/** One friend an offer can be made to. */
export interface MarketplaceRecipient {
    id: number;
    name: string;
}

/**
 * Build 116's `MarketplaceView.showOffer`: the friends an offer can go to - every friend, online or
 * not - by their names (`localeCompare`), as the `offer_recipient` menu lists them after
 * "Public offer".
 */
export const getMarketplaceRecipients = (friends: Readonly<Record<number, { playerId: number; name: string }>>): MarketplaceRecipient[] => Object.values(friends)
    .map(friend => ({ id: friend.playerId, name: friend.name }))
    .sort((a, b) => a.name.localeCompare(b.name));

/** The text `MarketplaceView.unk_0cf5ad` reads, whose `%friend%` is the recipient. */
export const MARKETPLACE_PRIVATE_OFFER_TEXT = 'inventory.marketplace.confirm_offer.private';

/**
 * `unk_0cf5ad`: what a private offer says of its recipient - the hotel's
 * `inventory.marketplace.confirm_offer.private` (`hasText`) with `friend`, else build 116's own
 * sentence.
 */
export const getMarketplacePrivateOfferLine = (name: string, hasText: boolean, translate: (key: string, defaultValue: string, replacements: Record<string, string>) => string): string => (hasText
    ? translate(MARKETPLACE_PRIVATE_OFFER_TEXT, '', { friend: name })
    : `Private offer for ${name}.`);
