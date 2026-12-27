// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { IPrizeLevelMessageData } from './IPrizeLevelMessageData';
import { PrizeMessageDataParser } from './PrizeMessageDataParser';

/** The prizes are sorted on `productCode`, ignoring case. */
export const PrizeLevelMessageDataParser = (wrapper: IMessageDataWrapper): IPrizeLevelMessageData => {
    const prizeLevelId = wrapper.readInt();
    const probabilityDenominator = wrapper.readInt();
    const prizes = ParseArray(wrapper, PrizeMessageDataParser);

    prizes.sort((a, b) => {
        const left = a.productCode.toLowerCase();
        const right = b.productCode.toLowerCase();

        return (left < right) ? -1 : ((left > right) ? 1 : 0);
    });

    return { prizeLevelId, probabilityDenominator, prizes };
};
