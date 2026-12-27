import { IPrizeMessageData } from './IPrizeMessageData';

/** One level of the prize table and its odds (1 in `probabilityDenominator`). */
export interface IPrizeLevelMessageData {
    prizeLevelId: number;
    probabilityDenominator: number;
    prizes: IPrizeMessageData[];
}
