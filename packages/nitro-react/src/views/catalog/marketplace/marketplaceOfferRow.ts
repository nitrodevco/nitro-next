/**
 * What every marketplace offer row, public and private, shows for a usable offer: `item_usage_state`
 * says used or unused, red when used and green when not.
 */
import { TemplateBinding } from '@nitrodevco/nitro-theme';

import { MarketplaceOfferData } from '#base/utils';

/** The used and unused text colours. */
const USABLE_USED_TEXT_COLOR = 0xCC0000;
const USABLE_UNUSED_TEXT_COLOR = 0x1E9B39;

export const marketplaceOfferUsageStateBinding = (offer: MarketplaceOfferData, t: (key: string) => string): TemplateBinding => ({
    visible: offer.isUsable,
    caption: offer.isUsable ? t(offer.isUsed ? 'catalog.marketplace.offer.used' : 'catalog.marketplace.offer.unused') : '',
    color: offer.isUsed ? USABLE_USED_TEXT_COLOR : USABLE_UNUSED_TEXT_COLOR,
});
