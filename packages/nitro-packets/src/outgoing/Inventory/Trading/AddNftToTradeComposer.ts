// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type AddNftToTradeComposerType = {
    /** The wallet asset ids to offer, the count first. */
    assetIds: readonly number[];
};

export class AddNftToTradeComposer implements IOutgoingPacket<AddNftToTradeComposerType> {
    public constructor(private params: AddNftToTradeComposerType) { }

    public compose(): (number | string | boolean)[] {
        const data: (number | string | boolean)[] = [];

        data.push(this.params.assetIds.length);

        for (const assetId of this.params.assetIds) {
            data.push(assetId);
        }

        return data;
    }
}
