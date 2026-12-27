// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IPrizeMessageSubProduct, PrizeMessageSubProductParser } from '../../../Data/PrizeMessageSubProductParser';
import { IPrizeMessageData } from './IPrizeMessageData';

export const PrizeMessageDataParser = (wrapper: IMessageDataWrapper): IPrizeMessageData => {
    const productCode = wrapper.readString();
    const productCount = wrapper.readInt();
    const isDeal = (productCount > 1);
    let productItemType = '';
    let productItemTypeId = 0;
    const subProducts: IPrizeMessageSubProduct[] = [];

    if (!isDeal) {
        productItemType = wrapper.readString();
        productItemTypeId = wrapper.readInt();
    } else {
        for (let i = 0; i < productCount; i++) subProducts.push(PrizeMessageSubProductParser(wrapper));
    }

    return { productCode, productCount, isDeal, productItemType, productItemTypeId, subProducts };
};
