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
