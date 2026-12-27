// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The asking price, the furni type (1 floor, 2 wall), the room item ids offered, then the friend the
 * offer is for. Answered by `PrivateMarketplaceMakeOfferResultMessage`. The header is the port's own
 * (7740), which only a server that has it answers.
 */
export type MakePrivateMarketplaceOfferComposerType = {
    price: number;
    furniType: number;
    itemRefs: number[];
    recipientUserId: number;
};

export class MakePrivateMarketplaceOfferComposer implements IOutgoingPacket<MakePrivateMarketplaceOfferComposerType> {
    public constructor(private params: MakePrivateMarketplaceOfferComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.price,
            this.params.furniType,
            this.params.itemRefs.length,
            ...this.params.itemRefs,
            this.params.recipientUserId,
        ];
    }
}
