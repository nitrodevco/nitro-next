// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetDailyQuestComposerType = {
    /** Whether an easy quest is asked for, else a hard one. */
    easy: boolean;
    /** Which of that difficulty's quests: 0 on a refresh, one more for each "another quest". */
    index: number;
};

export class GetDailyQuestComposer implements IOutgoingPacket<GetDailyQuestComposerType> {
    public constructor(private params: GetDailyQuestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.easy,
            this.params.index,
        ];
    }
}
