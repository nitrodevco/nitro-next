// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The own offers of one category (1 open, 2 sold, 3 expired). */
export type GetMarketplaceOwnOffersComposerType = {
    category: number;
};

export class GetMarketplaceOwnOffersComposer implements IOutgoingPacket<GetMarketplaceOwnOffersComposerType> {
    public constructor(private params: GetMarketplaceOwnOffersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.category,
        ];
    }
}
