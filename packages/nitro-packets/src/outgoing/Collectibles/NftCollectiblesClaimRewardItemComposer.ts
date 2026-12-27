// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Claim a set's completion reward for a wallet. */
export type NftCollectiblesClaimRewardItemComposerType = {
    collectionId: string;
    walletAddress: string;
};

export class NftCollectiblesClaimRewardItemComposer implements IOutgoingPacket<NftCollectiblesClaimRewardItemComposerType> {
    public constructor(private params: NftCollectiblesClaimRewardItemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.collectionId,
            this.params.walletAddress,
        ];
    }
}
