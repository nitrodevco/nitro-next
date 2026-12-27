// Body filled by hand: the packet sync must not replace it.
import { IWiredTransactionInfo } from './IWiredTransactionInfo';
import { WiredTransactionLogListType } from './WiredTransactionLogListType';

/** One page of a chest or room transaction log. */
export interface IWiredTransactionLogList {
    logListType: WiredTransactionLogListType;
    /** A long on the wire: the chest id or the room id, by `logListType`. */
    logListId: number;
    totalLogs: number;
    /** 1-based. */
    currentPage: number;
    /** The page size the server used. */
    amount: number;
    logs: IWiredTransactionInfo[];
}
