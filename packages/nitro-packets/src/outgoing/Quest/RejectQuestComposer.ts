// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RejectQuestComposerType = {
    questId: number;
};

export class RejectQuestComposer implements IOutgoingPacket<RejectQuestComposerType> {
    public constructor(private params: RejectQuestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.questId,
        ];
    }
}
