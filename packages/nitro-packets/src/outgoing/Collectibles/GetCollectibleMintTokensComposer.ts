// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The mint token balance of a wallet. */
export type GetCollectibleMintTokensComposerType = {
    walletAddress: string;
};

export class GetCollectibleMintTokensComposer implements IOutgoingPacket<GetCollectibleMintTokensComposerType> {
    public constructor(private params: GetCollectibleMintTokensComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.walletAddress,
        ];
    }
}
