// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * A received private offer bought, from its purchase confirmation. Answered by
 * `PrivateMarketplaceBuyResultMessage`. The header is the port's own (7743).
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
