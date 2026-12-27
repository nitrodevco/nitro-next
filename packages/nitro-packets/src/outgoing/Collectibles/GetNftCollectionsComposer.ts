// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The collection sets of a wallet (empty for none). */
export type GetNftCollectionsComposerType = {
    walletAddress: string;
};

export class GetNftCollectionsComposer implements IOutgoingPacket<GetNftCollectionsComposerType> {
    public constructor(private params: GetNftCollectionsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.walletAddress,
        ];
    }
}
