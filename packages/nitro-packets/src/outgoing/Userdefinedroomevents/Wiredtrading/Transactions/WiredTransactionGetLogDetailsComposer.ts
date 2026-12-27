// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket, WriteLong } from '@nitrodevco/nitro-api';

export type WiredTransactionGetLogDetailsComposerType = {
    /** `IWiredTransactionInfo.transactionId`. */
    transactionId: number;
};

/**
 * Answered by `WiredTransactionLogDetailsMessage`. Flash pushes `new Long(transactionId)`, which
 * goes out as two ints.
 */
export class WiredTransactionGetLogDetailsComposer implements IOutgoingPacket<WiredTransactionGetLogDetailsComposerType> {
    public constructor(private params: WiredTransactionGetLogDetailsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            ...WriteLong(this.params.transactionId),
        ];
    }
}
