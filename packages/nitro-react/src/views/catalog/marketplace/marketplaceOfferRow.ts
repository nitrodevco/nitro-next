/**
 * What build 116 does to every marketplace offer row it fills - its `_unmatched/l6e.js`, which the
 * public list (`MarketPlaceCatalogWidget.addListItem`) and the private one
 * (`UnknownClass_7924a9.render`) share: `item_usage_state` shows a usable offer's used or unused
 * text, red when used and green when not.
 */
import { TemplateBinding } from '@nitrodevco/nitro-theme';

import { MarketplaceOfferData } from '#base/utils';

/** `USABLE_USED_TEXT_COLOR` / `USABLE_UNUSED_TEXT_COLOR` (`l6e`'s `0xFFCC0000` / `0xFF1E9B39`), as text colours. */
const USABLE_USED_TEXT_COLOR = 0xCC0000;
const USABLE_UNUSED_TEXT_COLOR = 0x1E9B39;

export const marketplaceOfferUsageStateBinding = (offer: MarketplaceOfferData, t: (key: string) => string): TemplateBinding => ({
    visible: offer.isUsable,
    caption: offer.isUsable ? t(offer.isUsed ? 'catalog.marketplace.offer.used' : 'catalog.marketplace.offer.unused') : '',
    color: offer.isUsed ? USABLE_USED_TEXT_COLOR : USABLE_UNUSED_TEXT_COLOR,
});
