// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type PurchaseTargetedOfferComposerType = {
    offerId: number;
    quantity: number;
};

export class PurchaseTargetedOfferComposer implements IOutgoingPacket<PurchaseTargetedOfferComposerType> {
    public constructor(private params: PurchaseTargetedOfferComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.offerId,
            this.params.quantity,
        ];
    }
}
