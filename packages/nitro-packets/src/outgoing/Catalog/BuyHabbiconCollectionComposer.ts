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
