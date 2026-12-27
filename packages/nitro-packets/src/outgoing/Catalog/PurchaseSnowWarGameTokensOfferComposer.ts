// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type PurchaseSnowWarGameTokensOfferComposerType = {
    offerId: number;
};

export class PurchaseSnowWarGameTokensOfferComposer implements IOutgoingPacket<PurchaseSnowWarGameTokensOfferComposerType> {
    public constructor(private params: PurchaseSnowWarGameTokensOfferComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.offerId,
        ];
    }
}
