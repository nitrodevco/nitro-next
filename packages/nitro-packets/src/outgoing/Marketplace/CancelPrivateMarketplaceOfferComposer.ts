// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownPurchaseVipMembershipExtensionComposer_1793f2` - named after the public take
 * back it extends, `PurchaseVipMembershipExtensionComposer`: a sent private offer taken back, once
 * confirmed (`UnknownClass_7924a9.unk_494a9e`). Answered by `PrivateMarketplaceCancelResultMessage`.
 * The header is the port's own (7744).
 */
export type CancelPrivateMarketplaceOfferComposerType = {
    offerId: number;
};

export class CancelPrivateMarketplaceOfferComposer implements IOutgoingPacket<CancelPrivateMarketplaceOfferComposerType> {
    public constructor(private params: CancelPrivateMarketplaceOfferComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.offerId,
        ];
    }
}
