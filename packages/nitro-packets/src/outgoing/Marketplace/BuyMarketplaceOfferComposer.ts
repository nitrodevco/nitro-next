// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type BuyMarketplaceOfferComposerType = {
    offerId: number;
};

export class BuyMarketplaceOfferComposer implements IOutgoingPacket<BuyMarketplaceOfferComposerType> {
    public constructor(private params: BuyMarketplaceOfferComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.offerId,
        ];
    }
}
