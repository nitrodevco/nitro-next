// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetThreadsComposerType = {
    groupId: number;
    startIndex: number;
    amount: number;
};

export class GetThreadsComposer implements IOutgoingPacket<GetThreadsComposerType> {
    public constructor(private params: GetThreadsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.startIndex,
            this.params.amount,
        ];
    }
}
