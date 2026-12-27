// Body filled by hand: the packet sync must not replace it.
import { Byte, IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetHotLooksComposerType = {
    /** How many looks to send (20). The official client sends it as one byte. */
    amount: number;
};

export class GetHotLooksComposer implements IOutgoingPacket<GetHotLooksComposerType> {
    public constructor(private params: GetHotLooksComposerType) { }

    public compose(): (number | string | boolean | Byte)[] {
        return [
            new Byte(this.params.amount),
        ];
    }
}
