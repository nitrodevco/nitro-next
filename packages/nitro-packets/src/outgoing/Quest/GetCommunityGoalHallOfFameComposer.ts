// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetCommunityGoalHallOfFameComposerType = {
    /** The timing code the hall of fame's schedule answered. */
    code: string;
};

export class GetCommunityGoalHallOfFameComposer implements IOutgoingPacket<GetCommunityGoalHallOfFameComposerType> {
    public constructor(private params: GetCommunityGoalHallOfFameComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.code,
        ];
    }
}
