/**
 * The Habbo Club offers as the catalogue shows them. A club offer only ever has credits and activity
 * point prices.
 */
import { CatalogPricingModelEnum, CatalogPricingTypeEnum, IActivePage, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { IClubOfferData } from '@nitrodevco/nitro-packets';

import type { ClubBuyOfferData } from '#base/context/catalog';

/** `currency` is -1 for credits, else the activity point type. */
export interface ClubOfferPrice {
    amount: number;
    unit: number;
}

/** The VIP offer is marked `upgradeHcPeriodToVip` when it is the only VIP one; sorted by months. */
export const toClubBuyOffers = (offers: readonly IClubOfferData[]): ClubBuyOfferData[] => {
    const vipOffers = offers.filter(offer => offer.vip);

    return offers
        .map(offer => ({ ...offer, upgradeHcPeriodToVip: (vipOffers.length === 1) && (vipOffers[0] === offer) }))
        .sort((a, b) => a.months - b.months);
};

/**
 * From `catalog.vip.gift.promo` for a gift, else `catalog.vip.buy.promo`: a comma list of month
 * counts, of which the positive ones count.
 */
export const getClubPromotedMonths = (config: Record<string, unknown>, isGift: boolean): number[] => {
    const value = config[isGift ? 'catalog.vip.gift.promo' : 'catalog.vip.buy.promo'];

    if (((typeof value !== 'string') && (typeof value !== 'number')) || !String(value).length) return [];

    return String(value).split(',').map(part => parseInt(part, 10)).filter(months => !isNaN(months) && (months > 0));
};

/** Those with months, and of those only the promoted months when there are any. */
export const getClubOffersToShow = (offers: readonly ClubBuyOfferData[], config: Record<string, unknown>, isGift: boolean): ClubBuyOfferData[] => {
    const promoted = getClubPromotedMonths(config, isGift);

    return offers.filter(offer => (offer.months > 0) && (!promoted.length || promoted.includes(offer.months)));
};

/** Credits, then activity points; nothing to pay is `0` credits. */
export const getClubOfferPrices = (priceCredits: number, priceActivityPoints: number, activityPointType: number): ClubOfferPrice[] => {
    const prices: ClubOfferPrice[] = [];

    if (priceCredits > 0) prices.push({ amount: priceCredits, unit: -1 });
    if (priceActivityPoints > 0) prices.push({ amount: priceActivityPoints, unit: activityPointType });
    if (!prices.length) prices.push({ amount: 0, unit: -1 });

    return prices;
};

/**
 * For the purchase confirmation: no products, the product code as localization id, and no bundles,
 * rent or club level.
 */
export const clubBuyOfferAsPurchasableOffer = (offer: ClubBuyOfferData, page: IActivePage | undefined): IPurchasableOffer => ({
    pricingModel: CatalogPricingModelEnum.Unknown,
    pricingType: CatalogPricingTypeEnum.Credits,
    offerId: offer.offerId,
    localizationId: offer.productCode,
    priceInCredits: offer.priceCredits,
    priceInActivityPoints: offer.priceActivityPoints,
    activityPointType: offer.priceActivityPointType,
    priceInSilver: -1,
    giftable: offer.isGiftable,
    isRentOffer: false,
    clubLevel: 0,
    products: [],
    bundlePurchaseAllowed: false,
    isLazy: false,
    badgeCode: '',
    page,
});
