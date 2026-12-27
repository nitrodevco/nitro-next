// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ActivateQuestComposerType = {
    questId: number;
};

export class ActivateQuestComposer implements IOutgoingPacket<ActivateQuestComposerType> {
    public constructor(private params: ActivateQuestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.questId,
        ];
    }
}
