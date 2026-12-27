// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ForwardToACompetitionRoomComposerType = {
    goalCode: string;
    userId: number;
};

/** The competition room of that user. */
export class ForwardToACompetitionRoomComposer implements IOutgoingPacket<ForwardToACompetitionRoomComposerType> {
    public constructor(private params: ForwardToACompetitionRoomComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.goalCode,
            this.params.userId,
        ];
    }
}
