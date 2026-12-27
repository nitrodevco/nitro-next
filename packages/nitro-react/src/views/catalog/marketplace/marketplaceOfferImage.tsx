import { TemplateBindings } from '@nitrodevco/nitro-theme';

import { isMarketplaceUniqueLimitedItem, MarketplaceOfferData } from '#base/utils';
import { LimitedItemGridOverlayView } from '#base/views/shared/LimitedItemGridOverlayView';
import { RarityItemGridOverlayView } from '#base/views/shared/RarityItemGridOverlayView';

import { CatalogMarketplaceOfferImageView } from './CatalogMarketplaceOfferImageView';

/**
 * The 40x40 `image_container` of every marketplace offer row and of the purchase confirmation: the
 * icon, the limited item overlay, and the rarity overlay when the stuff data has a rarity level
 * (`rarityLevel >= 0`).
 */
export const marketplaceOfferImageBindings = (offer: MarketplaceOfferData, withExtraData: boolean): TemplateBindings => {
    const isLimited = isMarketplaceUniqueLimitedItem(offer) && !!offer.stuffData;
    const rarityLevel = offer.stuffData?.rarityLevel ?? -1;

    return {
        'image_container/item_image': {
            children: (
                <CatalogMarketplaceOfferImageView
                    offer={offer}
                    withExtraData={withExtraData}
                    width={40}
                    height={40}
                />
            ),
        },
        'image_container/unique_item_background_bitmap': { visible: isLimited },
        'image_container/unique_item_overlay_widget': isLimited
            ? { visible: true, children: <LimitedItemGridOverlayView serialNumber={offer.stuffData?.uniqueNumber ?? 0} /> }
            : { visible: false },
        'image_container/rarity_item_overlay_widget': (rarityLevel >= 0)
            ? { visible: true, children: <RarityItemGridOverlayView rarityLevel={rarityLevel} /> }
            : { visible: false },
    };
};
