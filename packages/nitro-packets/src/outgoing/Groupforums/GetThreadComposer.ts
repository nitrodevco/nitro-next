// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetThreadComposerType = {
    groupId: number;
    threadId: number;
};

export class GetThreadComposer implements IOutgoingPacket<GetThreadComposerType> {
    public constructor(private params: GetThreadComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.threadId,
        ];
    }
}
