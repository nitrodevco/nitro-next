// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** What renting a furni type again, or buying it out, costs. */
export type GetRentOrBuyoutOfferComposerType = {
    isWallItem: boolean;
    /** The furni type's `fullName`, which `FurniRentOrBuyoutOfferMessage` answers with. */
    furniTypeName: string;
    isBuyout: boolean;
};

export class GetRentOrBuyoutOfferComposer implements IOutgoingPacket<GetRentOrBuyoutOfferComposerType> {
    public constructor(private params: GetRentOrBuyoutOfferComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.isWallItem,
            this.params.furniTypeName,
            this.params.isBuyout,
        ];
    }
}
