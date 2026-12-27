// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Buy a collectibles shop offer into a wallet. */
export type NftStorePurchaseComposerType = {
    productCode: string;
    walletAddress: string;
};

export class NftStorePurchaseComposer implements IOutgoingPacket<NftStorePurchaseComposerType> {
    public constructor(private params: NftStorePurchaseComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.productCode,
            this.params.walletAddress,
        ];
    }
}
