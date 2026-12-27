// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ShopTargetedOfferViewedComposerType = {
    targetedOfferId: number;
    trackingState: number;
};

export class ShopTargetedOfferViewedComposer implements IOutgoingPacket<ShopTargetedOfferViewedComposerType> {
    public constructor(private params: ShopTargetedOfferViewedComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.targetedOfferId,
            this.params.trackingState,
        ];
    }
}
