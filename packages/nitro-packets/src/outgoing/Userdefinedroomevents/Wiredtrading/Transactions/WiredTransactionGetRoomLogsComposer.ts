// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredTransactionGetRoomLogsComposerType = {
    /** Flash sends `TransactionConfig.PAGE_SIZE`, or the chests tab's smaller preview amount. */
    pageSize: number;
    /** 1-based. */
    page: number;
};

/** Answered by `WiredTransactionLogListMessage`. The page size goes out before the page. */
export class WiredTransactionGetRoomLogsComposer implements IOutgoingPacket<WiredTransactionGetRoomLogsComposerType> {
    public constructor(private params: WiredTransactionGetRoomLogsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.pageSize,
            this.params.page,
        ];
    }
}
