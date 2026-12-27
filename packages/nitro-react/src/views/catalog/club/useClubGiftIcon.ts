/**
 * The icon a club gift's product container draws: the product's own icon for a single or multi
 * offer, `ctlg_pic_deal_icon_narrow` for a bundle. Only a multi offer shows `multiContainer`, with
 * `x<count>`.
 */
import { CatalogPricingModelEnum, IPurchasableOffer } from '@nitrodevco/nitro-api';

import { LayoutImage } from '#base/theme';
import { getOfferProduct } from '#base/utils';

const BUNDLE_ICON = LayoutImage('habbo-catalog-com/ctlg_pic_deal_icon_narrow.png');

export const useClubGiftIcon = (offer: IPurchasableOffer) => {
    const product = getOfferProduct(offer);
    const isBundle = (offer.pricingModel === CatalogPricingModelEnum.Bundle);
    const isMulti = (offer.pricingModel === CatalogPricingModelEnum.Multi);

    return {
        /**
         * The bundle's picture, or `undefined` when the product draws its own icon
         * (`CatalogProductIconView`).
         */
        bundleIcon: isBundle ? BUNDLE_ICON : undefined,
        product: isBundle ? undefined : product,
        multiCount: (isMulti && product) ? product.productCount : undefined,
    };
};
