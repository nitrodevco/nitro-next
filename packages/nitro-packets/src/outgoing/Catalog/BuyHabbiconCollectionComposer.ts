// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type BuyHabbiconCollectionComposerType = {
    collectionId: number;
};

export class BuyHabbiconCollectionComposer implements IOutgoingPacket<BuyHabbiconCollectionComposerType> {
    public constructor(private params: BuyHabbiconCollectionComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.collectionId,
        ];
    }
}
