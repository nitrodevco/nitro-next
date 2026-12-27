// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The collector score and level of a wallet. */
export type GetCollectorScoreComposerType = {
    walletAddress: string;
};

export class GetCollectorScoreComposer implements IOutgoingPacket<GetCollectorScoreComposerType> {
    public constructor(private params: GetCollectorScoreComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.walletAddress,
        ];
    }
}
