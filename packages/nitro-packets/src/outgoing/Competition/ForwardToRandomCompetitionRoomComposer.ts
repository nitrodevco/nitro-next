// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ForwardToRandomCompetitionRoomComposerType = {
    goalCode: string;
};

/** A random room entered in the goal's competition. */
export class ForwardToRandomCompetitionRoomComposer implements IOutgoingPacket<ForwardToRandomCompetitionRoomComposerType> {
    public constructor(private params: ForwardToRandomCompetitionRoomComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.goalCode,
        ];
    }
}
