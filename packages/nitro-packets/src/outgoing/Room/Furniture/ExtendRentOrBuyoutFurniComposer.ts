// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Extend or buy out a rented furni in the room. */
export type ExtendRentOrBuyoutFurniComposerType = {
    isWallItem: boolean;
    objectId: number;
    isBuyout: boolean;
};

export class ExtendRentOrBuyoutFurniComposer implements IOutgoingPacket<ExtendRentOrBuyoutFurniComposerType> {
    public constructor(private params: ExtendRentOrBuyoutFurniComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.isWallItem,
            this.params.objectId,
            this.params.isBuyout,
        ];
    }
}
