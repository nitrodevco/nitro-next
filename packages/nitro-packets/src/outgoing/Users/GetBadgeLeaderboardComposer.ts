// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetBadgeLeaderboardComposerType = {
    type: number;
    rarity: number;
    /** Which chunk of `chunkSize` entries. */
    chunkIndex: number;
    chunkSize: number;
};

export class GetBadgeLeaderboardComposer implements IOutgoingPacket<GetBadgeLeaderboardComposerType> {
    public constructor(private params: GetBadgeLeaderboardComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.type,
            this.params.rarity,
            this.params.chunkIndex,
            this.params.chunkSize,
        ];
    }
}
