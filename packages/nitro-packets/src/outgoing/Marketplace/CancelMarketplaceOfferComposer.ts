// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Take an own offer back. */
export type CancelMarketplaceOfferComposerType = {
    offerId: number;
};

export class CancelMarketplaceOfferComposer implements IOutgoingPacket<CancelMarketplaceOfferComposerType> {
    public constructor(private params: CancelMarketplaceOfferComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.offerId,
        ];
    }
}
