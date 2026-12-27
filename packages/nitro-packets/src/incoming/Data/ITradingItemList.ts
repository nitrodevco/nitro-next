// Body filled by hand: the packet sync must not replace it.
import { ITradingItemListData } from './ITradingItemListData';

/** What each side of a trade has put in. */
export interface ITradingItemList {
    firstUserID: number;
    firstUserItemArray: ITradingItemListData[];
    firstUserNumItems: number;
    firstUserNumCredits: number;
    secondUserID: number;
    secondUserItemArray: ITradingItemListData[];
    secondUserNumItems: number;
    secondUserNumCredits: number;
}
