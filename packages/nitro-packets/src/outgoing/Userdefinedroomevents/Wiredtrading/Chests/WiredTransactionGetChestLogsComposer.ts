// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredTransactionGetChestLogsComposerType = {
    /** The chest; when paging, `IWiredTransactionLogList.logListId`. */
    chestId: number;
    /** Flash sends `TransactionConfig.PAGE_SIZE`. */
    pageSize: number;
    /** 1-based. */
    page: number;
};

/** Answered by `WiredTransactionLogListMessage`. The page size goes out before the page. */
export class WiredTransactionGetChestLogsComposer implements IOutgoingPacket<WiredTransactionGetChestLogsComposerType> {
    public constructor(private params: WiredTransactionGetChestLogsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chestId,
            this.params.pageSize,
            this.params.page,
        ];
    }
}
