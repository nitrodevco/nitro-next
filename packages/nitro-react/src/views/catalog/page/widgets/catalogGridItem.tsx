/** A catalogue grid item (`ItemGridCatalogWidget`), cloned from the template the offer's price picks. */
import { CatalogPricingModelEnum, FurnitureTypeEnum, IProduct, IPurchasableOffer } from '@nitrodevco/nitro-api';
import { Template, TemplateBindings, TemplateItem } from '@nitrodevco/nitro-theme';
import { FederatedPointerEvent } from 'pixi.js';

import { CURRENCY_TYPE_SILVER, EFFECT_CLASSID_NINJA_DISAPPEAR, getCurrencyIconStyle, getOfferProduct } from '#base/utils';
import { LimitedItemGridOverlayView } from '#base/views/shared/LimitedItemGridOverlayView';

import { CatalogProductIconView } from '../../CatalogProductIconView';
import { catalogTemplateId } from '../catalogTemplates';

/** The selection border's colour, in the normal catalogue and the builders club. */
export const GRID_HILIGHT_NORMAL = 6538729;
export const GRID_HILIGHT_BUILDERS_CLUB = 16758076;

export interface CatalogGridItemOptions {
    templates: Record<string, Template>;
    config: Record<string, unknown>;
    /** The builders club takes the bare `gridItem` for every offer. */
    isBuilderPage: boolean;
    isActive: boolean;
    hilightColor: number;
    /** A bundle's number on the page, from 1. */
    bundleCounter?: number;
    /** The stuff data for the guild the page's furni are bought for. */
    guildStuffData?: readonly string[];
    onPointerDown?: (event: FederatedPointerEvent) => void;
    onPointerUp?: (event: FederatedPointerEvent) => void;
    onPointerOut?: (event: FederatedPointerEvent) => void;
}

/**
 * Credits with activity points take `grid_item_with_price_multi`, any other price
 * `grid_item_with_price_single`, and a free offer or a builders club page the bare `gridItem`.
 */
export const gridItemTemplateName = (offer: IPurchasableOffer, isBuilderPage: boolean) => {
    if (isBuilderPage || (!(offer.priceInCredits > 0) && !(offer.priceInActivityPoints > 0) && !(offer.priceInSilver > 0))) return 'gridItem';

    return ((offer.priceInCredits > 0) && (offer.priceInActivityPoints > 0)) ? 'grid_item_with_price_multi' : 'grid_item_with_price_single';
};

/** One product of a bundle. The items are never selected, so no highlight shows. */
export const bundleProductItem = (product: IProduct, key: string, templates: Record<string, Template>): TemplateItem => ({
    key,
    from: templates[catalogTemplateId('gridItem')],
    bindings: {
        '#ITEM_HILIGHT': { visible: false },
        image: { children: <CatalogProductIconView product={product} /> },
        clubLevelIcon: { visible: false },
        bundleCounter: { visible: false },
        multiContainer: { visible: product.productCount > 1 },
        multiCounter: { caption: `x${product.productCount}` },
    },
});

export const catalogGridItem = (offer: IPurchasableOffer, key: string, options: CatalogGridItemOptions): TemplateItem => {
    const { templates, config, isBuilderPage, isActive, hilightColor, bundleCounter, guildStuffData } = options;
    const product = getOfferProduct(offer);
    const name = gridItemTemplateName(offer, isBuilderPage);
    const priced = name !== 'gridItem';
    const isBundle = Number(offer.pricingModel) === Number(CatalogPricingModelEnum.Bundle);
    const isLimited = (Number(offer.pricingModel) === Number(CatalogPricingModelEnum.Single)) && !!product?.isUnique;
    const isWide = priced && !!offer.isSingleChatStyle;
    const addOnIcon = ((!!offer.badgeCode || !!offer.extraChatStyleCode) && (offer.products.length > 1))
        ? 'habbo-catalog-com-catalog_icon_badge_included'
        : (((offer.products.length === 2) && offer.products.some(item => (item.productType === FurnitureTypeEnum.Effect) && (item.classId === EFFECT_CLASSID_NINJA_DISAPPEAR)))
                ? 'habbo-catalog-com-catalog_icon_ninja_effect_included'
                : '');
    const icon = isBundle
        ? undefined
        : product && (
            <CatalogProductIconView
                product={product}
                width={isWide ? 60 : 36}
                height={36}
                guildStuffData={guildStuffData}
            />
        );

    const bindings: TemplateBindings = {
        '': { onPointerDown: options.onPointerDown, onPointerUp: options.onPointerUp, onPointerOut: options.onPointerOut },
        '#ITEM_HILIGHT': { visible: isActive },
        border_outline: { color: hilightColor },
        image: isBundle ? { asset: 'habbo-catalog-com-ctlg_pic_deal_icon_narrow' } : { children: isWide ? undefined : icon },
        badge_add_on: { asset: addOnIcon },
        clubLevelIcon: offer.clubLevel > 0 ? { visible: true, style: (offer.clubLevel === 1) ? '11' : '12' } : { visible: false },
        bundleCounter: { visible: isBundle && (bundleCounter !== undefined), caption: String(bundleCounter ?? '') },
        multiContainer: { visible: !!product && (product.productCount > 1) },
        multiCounter: { caption: product ? `x${product.productCount}` : '' },
        unique_item_background_bitmap: { visible: isLimited },
        unique_item_overlay_container: isLimited && product ? { visible: true, children: <LimitedItemGridOverlayView serialNumber={product.uniqueSize} /> } : { visible: false },
        unique_item_sold_out_bitmap: { visible: isLimited && !!product && (product.uniqueLeft === 0) },
    };

    if (priced) {
        bindings.wide_container = { visible: isWide };
        bindings.small_container = { visible: !isWide };
        bindings.image_wide = { children: isWide ? icon : undefined };

        // Credits on the left with points beside them, else the points or silver on the right.
        if ((offer.priceInCredits > 0) && (offer.priceInActivityPoints > 0)) {
            bindings.amount_text_left = { caption: String(offer.priceInCredits) };
            bindings.currency_indicator_bitmap_left = { style: String(getCurrencyIconStyle(-1, config, false)) };
            bindings.amount_text_right = { caption: String(offer.priceInActivityPoints) };
            bindings.currency_indicator_bitmap_right = { style: String(getCurrencyIconStyle(offer.activityPointType, config, false)) };
        } else {
            const [ amount, unit ] = (offer.priceInActivityPoints > 0)
                ? [ offer.priceInActivityPoints, offer.activityPointType ]
                : (offer.priceInSilver > 0) ? [ offer.priceInSilver, CURRENCY_TYPE_SILVER ] : [ offer.priceInCredits, -1 ];

            bindings.amount_text_right = { caption: String(amount) };
            bindings.currency_indicator_bitmap_right = { style: String(getCurrencyIconStyle(unit, config, false)) };
        }
    }

    return {
        key,
        from: templates[catalogTemplateId(name)],
        bindings,
        // A wide item takes the region's maximum width.
        arrange: isWide ? ({ root }) => root()?.setWidth(73) : undefined,
    };
};
