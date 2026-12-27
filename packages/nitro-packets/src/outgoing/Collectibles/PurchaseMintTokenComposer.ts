// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Buy a mint token pack with silver for a wallet. */
export type PurchaseMintTokenComposerType = {
    offerId: number;
    walletAddress: string;
};

export class PurchaseMintTokenComposer implements IOutgoingPacket<PurchaseMintTokenComposerType> {
    public constructor(private params: PurchaseMintTokenComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.offerId,
            this.params.walletAddress,
        ];
    }
}
