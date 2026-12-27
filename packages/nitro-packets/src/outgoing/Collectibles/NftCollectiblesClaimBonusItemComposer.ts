// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Claim a set's bonus item for a wallet. */
export type NftCollectiblesClaimBonusItemComposerType = {
    collectionId: string;
    walletAddress: string;
};

export class NftCollectiblesClaimBonusItemComposer implements IOutgoingPacket<NftCollectiblesClaimBonusItemComposerType> {
    public constructor(private params: NftCollectiblesClaimBonusItemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.collectionId,
            this.params.walletAddress,
        ];
    }
}
