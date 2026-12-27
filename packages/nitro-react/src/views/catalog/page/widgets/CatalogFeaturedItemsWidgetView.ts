import { CatalogFrontPageItemType, ICatalogFrontPageItem } from '@nitrodevco/nitro-api';
import { TemplateBindings } from '@nitrodevco/nitro-theme';

import { useCatalogStore } from '#base/context/catalog';
import { useConfigValue } from '#base/context/system';
import { useCatalogNavigation } from '#base/hooks';

import { useCatalogWidgetView } from '../catalogWidgetView';

/** The first item goes into `firstitem`, the list takes the rest up to the fourth. */
const MAX_ITEMS = 4;

/**
 * The front page's featured items (`featuredItemsWidget`): the catalogue's front page items, as the
 * last `CatalogPageMessage` that had any brought them.
 *
 * Pressing one opens its page by name or the page of its offer; `room_bundles_mobile` and
 * `mobile_subscriptions` go to the desktop's `room_bundles` and `hc_membership`. As in Flash, the
 * third type, an in-app purchase, does nothing.
 */
export const CatalogFeaturedItemsWidgetView = () => {
    const frontPageItems = useCatalogStore(x => x.frontPageItems);
    const imageLibraryUrl = useConfigValue<string>('image.library.url') ?? '';
    const { openPageByName, openPageByOfferId } = useCatalogNavigation();

    const onSelect = (item: ICatalogFrontPageItem) => {
        switch (item.type) {
            case CatalogFrontPageItemType.Page: {
                const location = String(item.value);

                if (location === 'room_bundles_mobile') return openPageByName('room_bundles');
                if (location === 'mobile_subscriptions') return openPageByName('hc_membership');

                return openPageByName(location);
            }
            case CatalogFrontPageItemType.ProductOffer:
                return openPageByOfferId(Number(item.value));
        }
    };

    const populateItem = (item: ICatalogFrontPageItem): TemplateBindings => ({
        item_title: { caption: item.itemName },
        item_image: item.itemPromoImage ? { asset: `${imageLibraryUrl}${item.itemPromoImage}` } : {},
        event_catcher_region: { onPointerDown: () => onSelect(item) },
    });

    const firstItem = frontPageItems[0];
    const firstBindings: TemplateBindings = firstItem
        ? Object.fromEntries(Object.entries(populateItem(firstItem)).map(([ key, binding ]) => [ `firstitem/${key}`, binding ]))
        : {};

    useCatalogWidgetView({
        bindings: {
            ...firstBindings,
            itemlist_featured: {
                items: frontPageItems.slice(1, MAX_ITEMS).map((item, index) => ({
                    key: String(index),
                    from: 'featured_item_template',
                    bindings: populateItem(item),
                })),
            },
        },
    });

    return null;
};
