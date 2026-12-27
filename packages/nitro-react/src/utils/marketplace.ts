/**
 * The marketplace's data and pure logic (`MarketPlaceLogic`), shared by the catalogue and the
 * inventory. `MarketplaceOfferData` is immutable: where Flash writes to a held offer, the object is
 * replaced. Views draw the furni icon from the room engine by type id.
 */
import { ICatalogNode, IFurnitureData, IObjectData } from '@nitrodevco/nitro-api';
import { IMarketPlaceOffersOffer, IPrivateMarketplaceOffer } from '@nitrodevco/nitro-packets';

/** A floor item and a wall item. */
export const MARKETPLACE_FURNI_TYPE_FLOOR = 1;
export const MARKETPLACE_FURNI_TYPE_WALL = 2;
/**
 * An emerald offer, which keeps its type. Only the public price line tells it apart.
 *
 * Not ported: the emerald buying, item stats and icons by furni kind (docs/feature-gaps.md).
 */
export const MARKETPLACE_FURNI_TYPE_NFT = 5;

/** The search's offer source: every offer, collectibles or furni. */
export const MARKETPLACE_OFFER_SOURCE_ALL = 0;
export const MARKETPLACE_OFFER_SOURCE_COLLECTIBLES = 1;
export const MARKETPLACE_OFFER_SOURCE_FURNI = 2;

/**
 * The `offer_source_dropmenu` entries in wire order. English, not hotel texts, as in Habbo's
 * JavaScript client.
 */
export const MARKETPLACE_OFFER_SOURCE_OPTIONS: readonly string[] = [ 'All', 'Collectibles', 'Furni' ];

/** Offer status: ongoing, sold, expired. */
export const MARKETPLACE_OFFER_STATUS_ONGOING = 1;
export const MARKETPLACE_OFFER_STATUS_SOLD = 2;
export const MARKETPLACE_OFFER_STATUS_EXPIRED = 3;

/** The own offers' categories: open, sold, expired. */
export const MARKETPLACE_OWN_CATEGORY_OPEN = 1;
export const MARKETPLACE_OWN_CATEGORY_SOLD = 2;
export const MARKETPLACE_OWN_CATEGORY_EXPIRED = 3;

/** Only sold and expired offers can be marked seen. */
export const isMarketplaceOwnCategoryClearable = (category: number) => ((category === MARKETPLACE_OWN_CATEGORY_SOLD) || (category === MARKETPLACE_OWN_CATEGORY_EXPIRED));

/** Which header the purchase confirmation shows. */
export const MARKETPLACE_PURCHASE_CONFIRM_TYPE_NORMAL = 1;
export const MARKETPLACE_PURCHASE_CONFIRM_TYPE_HIGHER = 2;
export const MARKETPLACE_PURCHASE_CONFIRM_TYPE_3 = 3;

/** Success, and the result worded as an item that cannot be traded. */
export const MARKETPLACE_MAKE_OFFER_RESULT_OK = 1;
export const MARKETPLACE_MAKE_OFFER_RESULT_NOT_TRADEABLE = 5;

/** A floor item, a wall item, a limited item. */
export const MARKETPLACE_STATS_CATEGORY_FLOOR = 1;
export const MARKETPLACE_STATS_CATEGORY_WALL = 2;
export const MARKETPLACE_STATS_CATEGORY_UNIQUE = 3;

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

/** An own offer has no offer count or usage state, but has its status time. */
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

/** A text from the hotel's, with a fallback English when it has none. */
export type MarketplaceLocalize = (key: string, fallback: string) => string;

export const isMarketplaceNftOffer = (offer: MarketplaceOfferData) => (offer.furniType === MARKETPLACE_FURNI_TYPE_NFT);

/** Collectibles and furni are themselves; any other entry is every offer. */
export const resolveMarketplaceOfferSource = (selection: number) => (((selection === MARKETPLACE_OFFER_SOURCE_COLLECTIBLES) || (selection === MARKETPLACE_OFFER_SOURCE_FURNI)) ? selection : MARKETPLACE_OFFER_SOURCE_ALL);

/**
 * A public offer's price line: `Emeralds` for an emerald offer, else `Credits`, and `' - '` for no
 * average.
 */
export const getMarketplacePublicPriceText = (offer: MarketplaceOfferData, localize: MarketplaceLocalize): string => {
    const currency = isMarketplaceNftOffer(offer) ? localize('catalog.marketplace.offer.emeralds', 'Emeralds') : localize('catalog.marketplace.offer.credits', 'Credits');

    return localize('catalog.marketplace.offer.price_public_item.currency', 'Price: %price% %currency% (Average: %average%)')
        .replace('%price%', String(offer.price))
        .replace('%average%', (offer.averagePrice !== 0) ? String(offer.averagePrice) : ' - ')
        .replace('%currency%', currency);
};

export const isMarketplaceUniqueLimitedItem = (offer: MarketplaceOfferData) => ((offer.stuffData?.uniqueNumber ?? 0) > 0);

/** A wall item of class `poster`, with its poster id as the extra data. */
export const isMarketplacePosterItem = (offer: MarketplaceOfferData, wallItems: Record<number, IFurnitureData>) => ((offer.furniType === MARKETPLACE_FURNI_TYPE_WALL) && (offer.extraData !== undefined) && (wallItems[offer.furniId]?.className === 'poster'));

/** A poster's `poster_<id>_name`, else `roomItem.name.<id>` or `wallItem.name.<id>`, '' for neither type. */
export const getMarketplaceNameLocalizationKey = (offer: MarketplaceOfferData, wallItems: Record<number, IFurnitureData>): string => {
    if (isMarketplacePosterItem(offer, wallItems)) return `poster_${offer.extraData}_name`;
    if (offer.furniType === MARKETPLACE_FURNI_TYPE_FLOOR) return `roomItem.name.${offer.furniId}`;
    if (offer.furniType === MARKETPLACE_FURNI_TYPE_WALL) return `wallItem.name.${offer.furniId}`;

    return '';
};

/** As the name, with `_desc` or `.desc.`. */
export const getMarketplaceDescriptionLocalizationKey = (offer: MarketplaceOfferData, wallItems: Record<number, IFurnitureData>): string => {
    if (isMarketplacePosterItem(offer, wallItems)) return `poster_${offer.extraData}_desc`;
    if (offer.furniType === MARKETPLACE_FURNI_TYPE_FLOOR) return `roomItem.desc.${offer.furniId}`;
    if (offer.furniType === MARKETPLACE_FURNI_TYPE_WALL) return `wallItem.desc.${offer.furniId}`;

    return '';
};

/** The offer's name and description texts, from the furni data's localizations or a poster's. */
export const getMarketplaceOfferTexts = (offer: MarketplaceOfferData, wallItems: Record<number, IFurnitureData>, t: (key: string, defaultValue?: string) => string): { name: string; description: string } => {
    const nameKey = getMarketplaceNameLocalizationKey(offer, wallItems);
    const descriptionKey = getMarketplaceDescriptionLocalizationKey(offer, wallItems);

    return { name: nameKey ? t(nameKey, '') : '', description: descriptionKey ? t(descriptionKey, '') : '' };
};

export const resolveMarketplaceStatsCategory = (offer: MarketplaceOfferData) => {
    if (isMarketplaceUniqueLimitedItem(offer)) return MARKETPLACE_STATS_CATEGORY_UNIQUE;

    return (offer.furniType === MARKETPLACE_FURNI_TYPE_WALL) ? MARKETPLACE_STATS_CATEGORY_WALL : MARKETPLACE_STATS_CATEGORY_FLOOR;
};

/**
 * What the seller gets: the asking price less the selling fee and a tax that grows with the price up
 * to half of it at `halfTaxLimit`, rounded to three places, then up.
 */
export const calculateMarketplaceFinalPrice = (price: number, sellingFeePercentage: number, halfTaxLimit: number): number => {
    const tax = Math.ceil(Math.round(1000 * (price * ((sellingFeePercentage / 100) + ((0.5 * price) / halfTaxLimit)))) / 1000);

    return price - tax;
};

export const formatMarketplaceStatusTime = (statusTime: number) => new Date(statusTime).toLocaleString();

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

/** The offers made to the user, or by them. */
export type PrivateMarketplaceDirection = 'received' | 'sent';

/** A private marketplace page, which the client makes itself. */
export interface PrivateMarketplacePage {
    pageId: number;
    pageName: string;
    direction: PrivateMarketplaceDirection;
    /** The title's text key, with its English. */
    localizationKey: string;
    title: string;
}

/** Under page ids the server never uses. */
export const PRIVATE_MARKETPLACE_PAGES: readonly PrivateMarketplacePage[] = [
    { pageId: -2, pageName: 'marketplace_private_for_me', direction: 'received', localizationKey: 'shop.marketplace.private.offers', title: 'Private for me' },
    { pageId: -3, pageName: 'marketplace_my_private_offers', direction: 'sent', localizationKey: 'shop.marketplace.my.private.offers', title: 'My private offers' },
];

/** A private page is shown on this layout without asking the server for it. */
export const PRIVATE_MARKETPLACE_LAYOUT = 'marketplace_private';

/**
 * The private pages join this page's children. `martketplace_my_sales` is the client's own typo,
 * matched too.
 */
const MARKETPLACE_OFFERS_PAGE = 'marketplace_offers';
const MARKETPLACE_MY_SALES_PAGES = [ 'martketplace_my_sales', 'marketplace_my_sales' ];

export const getPrivateMarketplacePage = (pageId: number): PrivateMarketplacePage | undefined => PRIVATE_MARKETPLACE_PAGES.find(page => page.pageId === pageId);

/** A private page is opened and searched like a server's. */
export const isPrivateMarketplacePageId = (pageId: number) => (getPrivateMarketplacePage(pageId) !== undefined);

/**
 * Depth first over the visible nodes, the first with a visible `marketplace_offers` child, where the
 * private pages go. Only the normal catalogue looks for it.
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
 * That node's children with the private pages in them: where `marketplace_offers` or the sales page
 * stood first, the offers, "Private for me", the sales page if any, then "My private offers". Each
 * shows the offers page's icon, "My private offers" the sales page's when there is one.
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

/** A private offer as a marketplace offer, one of it on offer. */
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

/** One friend an offer can be made to. */
export interface MarketplaceRecipient {
    id: number;
    name: string;
}

/**
 * The friends an offer can go to, online or not, sorted by name; the `offer_recipient` menu lists
 * them after "Public offer".
 */
export const getMarketplaceRecipients = (friends: Readonly<Record<number, { playerId: number; name: string }>>): MarketplaceRecipient[] => Object.values(friends)
    .map(friend => ({ id: friend.playerId, name: friend.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
