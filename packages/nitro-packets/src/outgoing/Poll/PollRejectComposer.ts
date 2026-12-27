// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type PollRejectComposerType = {
    pollId: number;
};

export class PollRejectComposer implements IOutgoingPacket<PollRejectComposerType> {
    public constructor(private params: PollRejectComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.pollId,
        ];
    }
}
