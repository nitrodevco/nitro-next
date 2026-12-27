// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SetTargetedOfferStateComposerType = {
    targetedOfferId: number;
    trackingState: number;
};

export class SetTargetedOfferStateComposer implements IOutgoingPacket<SetTargetedOfferStateComposerType> {
    public constructor(private params: SetTargetedOfferStateComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.targetedOfferId,
            this.params.trackingState,
        ];
    }
}
