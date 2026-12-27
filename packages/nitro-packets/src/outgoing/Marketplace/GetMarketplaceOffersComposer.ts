// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * A search: price range (-1 for none), text, sort type and whether limited items are combined, then
 * the offer source (0 all, 1 collectibles, 2 furni). A server that does not read the source leaves
 * it behind.
 */
export type GetMarketplaceOffersComposerType = {
    minPrice: number;
    maxPrice: number;
    searchString: string;
    sortType: number;
    combineUniques: boolean;
    offerSource: number;
};

export class GetMarketplaceOffersComposer implements IOutgoingPacket<GetMarketplaceOffersComposerType> {
    public constructor(private params: GetMarketplaceOffersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.minPrice,
            this.params.maxPrice,
            this.params.searchString,
            this.params.sortType,
            this.params.combineUniques,
            this.params.offerSource,
        ];
    }
}
