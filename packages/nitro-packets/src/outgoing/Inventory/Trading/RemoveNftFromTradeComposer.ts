// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RemoveNftFromTradeComposerType = {
    /** The wallet asset id to take back out. */
    assetId: number;
};

export class RemoveNftFromTradeComposer implements IOutgoingPacket<RemoveNftFromTradeComposerType> {
    public constructor(private params: RemoveNftFromTradeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.assetId,
        ];
    }
}
