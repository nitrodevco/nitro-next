// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Move everything in the Collector wallet to another wallet. */
export type NftTransferAssetsComposerType = {
    walletAddress: string;
};

export class NftTransferAssetsComposer implements IOutgoingPacket<NftTransferAssetsComposerType> {
    public constructor(private params: NftTransferAssetsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.walletAddress,
        ];
    }
}
