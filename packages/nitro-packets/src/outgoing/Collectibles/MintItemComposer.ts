// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Mint one inventory furni into a wallet. */
export type MintItemComposerType = {
    itemId: number;
    walletAddress: string;
};

export class MintItemComposer implements IOutgoingPacket<MintItemComposerType> {
    public constructor(private params: MintItemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.itemId,
            this.params.walletAddress,
        ];
    }
}
