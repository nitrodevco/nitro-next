// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * A sent private offer taken back, once confirmed. Answered by
 * `PrivateMarketplaceCancelResultMessage`. The header is the port's own (7744).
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
