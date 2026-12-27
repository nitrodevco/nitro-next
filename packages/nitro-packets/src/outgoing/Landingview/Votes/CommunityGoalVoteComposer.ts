// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CommunityGoalVoteComposerType = {
    /** The option voted for, 1 or 2. */
    vote: number;
};

export class CommunityGoalVoteComposer implements IOutgoingPacket<CommunityGoalVoteComposerType> {
    public constructor(private params: CommunityGoalVoteComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.vote,
        ];
    }
}
