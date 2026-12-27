// Body filled by hand: the packet sync must not replace it.
import { IWiredTransactionFurniAmount } from './IWiredTransactionFurniAmount';
import { IWiredTransactionInfo } from './IWiredTransactionInfo';

export interface IWiredTransactionDetails {
    transactionInfo: IWiredTransactionInfo;
    chestIds: number[];
    depositedFurnis: IWiredTransactionFurniAmount[];
    withdrawnFurnis: IWiredTransactionFurniAmount[];
    /** The server had to leave part of the transaction out. */
    isIncompleteData: boolean;
}
