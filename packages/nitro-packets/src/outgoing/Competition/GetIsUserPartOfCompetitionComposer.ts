// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetIsUserPartOfCompetitionComposerType = {
    goalCode: string;
};

/** Whether the user has a room in the goal's competition. */
export class GetIsUserPartOfCompetitionComposer implements IOutgoingPacket<GetIsUserPartOfCompetitionComposerType> {
    public constructor(private params: GetIsUserPartOfCompetitionComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.goalCode,
        ];
    }
}
