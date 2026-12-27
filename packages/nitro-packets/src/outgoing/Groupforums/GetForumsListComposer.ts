// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetForumsListComposerType = {
    listCode: number;
    startIndex: number;
    amount: number;
};

/** The list (0 active, 1 popular, 2 my groups), where it starts and how many. */
export class GetForumsListComposer implements IOutgoingPacket<GetForumsListComposerType> {
    public constructor(private params: GetForumsListComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.listCode,
            this.params.startIndex,
            this.params.amount,
        ];
    }
}
