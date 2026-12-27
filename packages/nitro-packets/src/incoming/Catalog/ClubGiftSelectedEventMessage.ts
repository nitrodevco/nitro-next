// Body filled by hand: the packet sync must not replace it.
import { ICatalogProduct, IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { CatalogProductParser } from './Data/CatalogProductParser';

/** The club gift picked, and its products (`CatalogPageMessageProductData`). */
export type ClubGiftSelectedEventMessageType = {
    productCode: string;
    products: ICatalogProduct[];
};

export class ClubGiftSelectedEventMessage implements IIncomingPacket<ClubGiftSelectedEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): ClubGiftSelectedEventMessageType {
        const productCode = wrapper.readString();
        const products: ICatalogProduct[] = [];

        let count = wrapper.readInt();

        while (count > 0) {
            products.push(CatalogProductParser(wrapper));
            count--;
        }

        return { productCode, products };
    }
}
