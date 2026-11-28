// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownRecycleItemsMessageComposer_0f8024` - named after the public buy it extends,
 * `RecycleItemsMessageComposer`: a received private offer bought, from its purchase confirmation
 * (`UnknownClass_7924a9.unk_4991f1`). Answered by `PrivateMarketplaceBuyResultMessage`. The header is
 * the port's own (7743).
 */
export type BuyPrivateMarketplaceOfferComposerType = {
    offerId: number;
};

export class BuyPrivateMarketplaceOfferComposer implements IOutgoingPacket<BuyPrivateMarketplaceOfferComposerType> {
    public constructor(private params: BuyPrivateMarketplaceOfferComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.offerId,
        ];
    }
}
