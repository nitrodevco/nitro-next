/**
 * Turns the server's catalogue offers into the offers the pages show, for pages, single offers and
 * search hits. Every product is kept whatever its type: an effect, badge, bot, club, chat style or
 * habbicon product has no furniture data and is drawn from its type and extraParam.
 *
 * Pure: furniture and product data come in as `CatalogFurnitureLookup`, which the system store's
 * state is.
 */
import { CatalogPricingModelEnum, CatalogPricingTypeEnum, CatalogTypeEnum, FurnitureTypeEnum, ICatalogOffer, IFurnitureData, IProduct, IProductData, IPurchasableOffer } from '@nitrodevco/nitro-api';

import type { GameTokensOffer } from '#base/context/game-tokens';

import { FurnitureDataLookup, getFurnitureDataForProductType } from './furnitureData';

export interface CatalogFurnitureLookup extends FurnitureDataLookup {
    readonly productData: Record<string, IProductData>;
}

/** The effect a bundle may carry along as an add-on. */
export const EFFECT_CLASSID_NINJA_DISAPPEAR = 108;

/** Without the badge, ninja disappear effect and chat style a bundle carries along. */
export const stripAddonProducts = (products: IProduct[]) => {
    if (products.length === 1) return products;

    return products.filter(product => ((product.productType !== FurnitureTypeEnum.Badge) && !((product.productType === FurnitureTypeEnum.Effect) && (product.classId === EFFECT_CLASSID_NINJA_DISAPPEAR)) && (product.productType !== FurnitureTypeEnum.ChatStyle)));
};

/** One chat style, alone or with a badge. */
const isSingleChatStyle = (products: IProduct[]) => (((products.length === 1) && (products[0].productType === FurnitureTypeEnum.ChatStyle))
    || ((products.length === 2) && (((products[0].productType === FurnitureTypeEnum.ChatStyle) && (products[1].productType === FurnitureTypeEnum.Badge)) || ((products[0].productType === FurnitureTypeEnum.Badge) && (products[1].productType === FurnitureTypeEnum.ChatStyle)))));

const getPricingModelForProducts = (products: IProduct[], singleChatStyle: boolean) => {
    if (singleChatStyle) return CatalogPricingModelEnum.Single;

    const stripped = stripAddonProducts(products);

    if (stripped.length === 1) return stripped[0].productCount === 1 ? CatalogPricingModelEnum.Single : CatalogPricingModelEnum.Multi;

    if (stripped.length > 1) return CatalogPricingModelEnum.Bundle;

    return CatalogPricingModelEnum.Unknown;
};

const getPricingTypeForOffer = (offer: ICatalogOffer) => {
    if (offer.costCredits > 0 && offer.costCurrency > 0) return CatalogPricingTypeEnum.CreditsActivityPoints;

    if (offer.costCredits > 0) return CatalogPricingTypeEnum.Credits;

    if (offer.costCurrency > 0) return CatalogPricingTypeEnum.ActivityPoints;

    if (offer.costSilver > 0) return CatalogPricingTypeEnum.Silver;

    return CatalogPricingTypeEnum.None;
};

/** The two wired storage bundles whose storage furni counts five. */
const getProductCountOverride = (localizationId: string, furnitureData: IFurnitureData | undefined, productCount: number) => {
    if ((localizationId === 'wf_storage_furni_bd') && (furnitureData?.className === 'wf_storage_furni1')) return 5;

    if ((localizationId === 'wf_storage_coins_bd') && (furnitureData?.className === 'wf_storage_coins2')) return 5;

    return productCount;
};

/** A Builders Club offer, which may come with no products. */
export const isBuildersClubLocalization = (localizationId: string) => ((localizationId.indexOf('builders_club') === 0) || (localizationId.indexOf('loyalty_bc') === 0));

/**
 * The one product an offer is about: its only one, the one beside a badge, or the first once add-ons
 * are stripped.
 */
export const getOfferProduct = (offer: IPurchasableOffer): IProduct | undefined => {
    const products = offer.products;

    if (!products.length) return undefined;

    if (products.length === 1) return products[0];

    if ((products.length === 2) && ((products[1].productType === FurnitureTypeEnum.Badge) || (products[0].productType === FurnitureTypeEnum.Badge))) return (products[0].productType === FurnitureTypeEnum.Badge) ? products[1] : products[0];

    return stripAddonProducts(products)[0];
};

/**
 * The product data the offer's localization id names. A server whose offers carry the furni's class
 * name (`anna_chair*1`) instead of the product code (`anna_chair_blue`) has none, so the furni
 * data's name and description stand in. Flash would show the raw `${...}` key there.
 */
export const getOfferProductData = (localizationId: string, furnitureData: IFurnitureData | undefined, lookup: CatalogFurnitureLookup): IProductData | undefined => {
    const productData = lookup.productData[localizationId];

    if (productData || !furnitureData?.localizedName) return productData;

    return { code: localizationId, name: furnitureData.localizedName, description: furnitureData.description ?? '' };
};

/**
 * For a furni offer and an offer of one product (`PRICING_MODEL_SINGLE`), the furni's name in the
 * active language comes before the product data's. The furni data is looked up again, since a
 * product keeps the furni data it was made with while names can change.
 */
export const getOfferTranslatedName = (offer: IPurchasableOffer, product: IProduct | undefined, lookup: FurnitureDataLookup): string | undefined => {
    if (!product || (!offer.isLazy && (offer.pricingModel !== CatalogPricingModelEnum.Single))) return undefined;

    return getFurnitureDataForProductType(lookup, product.productType, product.classId)?.translatedName;
};

/**
 * Makes a page offer. An offer with no products is dropped unless it is a Builders Club one, and a
 * bundle or multi offer outside the normal catalogue is dropped.
 */
export const processCatalogOffer = (offer: ICatalogOffer, catalogType: CatalogTypeEnum, lookup: CatalogFurnitureLookup): IPurchasableOffer | undefined => {
    if (!offer) return undefined;

    const products: IProduct[] = offer.products.map((product) => {
        const furnitureData = getFurnitureDataForProductType(lookup, product.productType, product.spriteId);
        const productData = getOfferProductData(offer.localizationId, furnitureData, lookup);

        return {
            productType: product.productType,
            classId: product.spriteId,
            extraParam: product.extraParam,
            productCount: getProductCountOverride(offer.localizationId, furnitureData, product.quantity),
            productData,
            furnitureData,
            isUnique: product.isUnique,
            uniqueSize: product.uniqueSize,
            uniqueLeft: product.uniqueRemaining,
        };
    });

    if (!products.length && !isBuildersClubLocalization(offer.localizationId)) return undefined;

    const singleChatStyle = isSingleChatStyle(products);

    // The first badge, or (for more than a chat style) the first chat style, whichever comes first.
    let badgeCode: string | undefined = undefined;
    let extraChatStyleCode: string | undefined = undefined;

    for (const product of products) {
        if (product.productType === FurnitureTypeEnum.Badge) {
            badgeCode = product.extraParam;
            break;
        }

        if (!singleChatStyle && (product.productType === FurnitureTypeEnum.ChatStyle)) {
            extraChatStyleCode = product.extraParam;
            break;
        }
    }

    const purchasableOffer: IPurchasableOffer = {
        pricingModel: getPricingModelForProducts(products, singleChatStyle),
        pricingType: getPricingTypeForOffer(offer),
        offerId: offer.id,
        localizationId: offer.localizationId,
        priceInCredits: offer.costCredits,
        priceInActivityPoints: offer.costCurrency,
        activityPointType: offer.costCurrencyType,
        priceInSilver: offer.costSilver,
        giftable: offer.canGift,
        isRentOffer: offer.rentable,
        clubLevel: offer.clubLevel,
        products,
        bundlePurchaseAllowed: offer.canBundle,
        isLazy: false,
        page: undefined,
        badgeCode,
        extraChatStyleCode,
        isSingleChatStyle: singleChatStyle,
    };

    if (!((catalogType === CatalogTypeEnum.Normal) || ((purchasableOffer.pricingModel !== CatalogPricingModelEnum.Bundle) && (purchasableOffer.pricingModel !== CatalogPricingModelEnum.Multi)))) return undefined;

    return purchasableOffer;
};

/**
 * A search hit as a lazy offer (`FurnitureOffer`): it carries the furniture only, and selecting it
 * asks the server for the real offer. The search names the offer it found the furni by; without one
 * it is the rent offer, else the purchase offer.
 */
export const processFurnitureAsOffer = (furnitureData: IFurnitureData, lookup: CatalogFurnitureLookup, offerId?: number, isRentOffer?: boolean): IPurchasableOffer | undefined => {
    if (!furnitureData) return undefined;

    const rent = isRentOffer ?? (furnitureData.rentOfferId > -1);

    return {
        pricingModel: CatalogPricingModelEnum.Furniture,
        pricingType: CatalogPricingTypeEnum.None,
        offerId: offerId ?? (rent ? furnitureData.rentOfferId : furnitureData.purchaseOfferId),
        localizationId: `${(furnitureData.type === FurnitureTypeEnum.Wall) ? 'wallItem' : 'roomItem'}.name.${furnitureData.id}`,
        priceInCredits: 0,
        priceInActivityPoints: 0,
        activityPointType: 0,
        priceInSilver: 0,
        giftable: false,
        isRentOffer: rent,
        clubLevel: 0,
        products: [
            {
                productType: furnitureData.type,
                classId: furnitureData.id,
                extraParam: furnitureData.customParams,
                productCount: 1,
                productData: lookup.productData[furnitureData.className],
                furnitureData,
                isUnique: false,
                uniqueSize: 0,
                uniqueLeft: 0,
            },
        ],
        bundlePurchaseAllowed: false,
        isLazy: true,
        page: undefined,
        badgeCode: '',
    };
};

/**
 * A snowwar game token offer as the purchase confirmation shows it (`GameTokensOffer`): no page or
 * products, paid in credits, never giftable or a bundle, and `priceInSilver` -1 so no silver price
 * shows.
 */
export const gameTokensOfferAsPurchasableOffer = (offer: GameTokensOffer): IPurchasableOffer => ({
    pricingModel: CatalogPricingModelEnum.Unknown,
    pricingType: CatalogPricingTypeEnum.Credits,
    offerId: offer.offerId,
    localizationId: offer.localizationId,
    priceInCredits: offer.priceInCredits,
    priceInActivityPoints: offer.priceInActivityPoints,
    activityPointType: offer.activityPointType,
    priceInSilver: -1,
    giftable: false,
    isRentOffer: false,
    clubLevel: 0,
    products: [],
    bundlePurchaseAllowed: false,
    isLazy: false,
    page: undefined,
    badgeCode: '',
    extraChatStyleCode: '',
    isSingleChatStyle: false,
});
