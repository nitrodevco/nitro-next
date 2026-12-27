// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type AcceptQuestComposerType = {
    questId: number;
};

export class AcceptQuestComposer implements IOutgoingPacket<AcceptQuestComposerType> {
    public constructor(private params: AcceptQuestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.questId,
        ];
    }
}
