// Body filled by hand from D:\Habbo\packet-tool\out - the generator has no preserve step, so re-apply after a regeneration.
import { GetObjectDataForFlags, GetObjectDataFromWrapper, IIncomingPacket, IMessageDataWrapper, IObjectData } from '@nitrodevco/nitro-api';

import { IMarketPlaceOffersOffer } from './Data/IMarketPlaceOffersOffer';

/**
 * Flash `MarketPlaceOffersEvent`: a search's offers, then the hits. Build 116's
 * `MarketPlaceOffersParser` adds offer type 5, an emerald (NFT) offer: its product code, the furni
 * type id and its kind (1 floor, 2 wall), and no stuff data. A type it does not know reads no body.
 */
export type MarketPlaceOffersMessageType = {
    offers: IMarketPlaceOffersOffer[];
    totalItemsFound: number;
};

export class MarketPlaceOffersMessage implements IIncomingPacket<MarketPlaceOffersMessageType> {
    public parse(wrapper: IMessageDataWrapper): MarketPlaceOffersMessageType {
        const offers: IMarketPlaceOffersOffer[] = [];
        const count = wrapper.readInt();

        for (let i = 0; i < count; i++) {
            let furniId = 0;
            let isUsable = false;
            let isUsed = false;
            let extraData = '';
            let stuffData: IObjectData | undefined;
            let productCode: string | undefined;
            let nftFurniKind = 0;
            const offerId = wrapper.readInt();
            const status = wrapper.readInt();
            let furniType = wrapper.readInt();

            if (furniType === 1 || furniType === 4) {
                furniId = wrapper.readInt();
                stuffData = GetObjectDataFromWrapper(wrapper);
                isUsable = furniType === 4;
                if (isUsable) {
                    isUsed = wrapper.readBoolean();
                    furniType = 1;
                }
            } else if (furniType === 2) {
                furniId = wrapper.readInt();
                extraData = wrapper.readString();
            } else if (furniType === 3) {
                furniId = wrapper.readInt();
                stuffData = GetObjectDataForFlags(0);
                stuffData.uniqueNumber = wrapper.readInt();
                stuffData.uniqueSeries = wrapper.readInt();
                furniType = 1;
            } else if (furniType === 5) {
                productCode = wrapper.readString();
                furniId = wrapper.readInt();
                nftFurniKind = wrapper.readInt();
            }
            const price = wrapper.readInt();
            const timeLeftMinutes = wrapper.readInt();
            const averagePrice = wrapper.readInt();
            const offerCount = wrapper.readInt();
            const offer: IMarketPlaceOffersOffer = { offerId, furniId, furniType, extraData, stuffData, price, status, timeLeftMinutes, averagePrice, offerCount, statusTime: NaN, isUsable, isUsed, productCode, nftFurniKind };

            // The client keeps the first 500 offers and only reads past the rest.
            if (i < 500) offers.push(offer);
        }

        const totalItemsFound = wrapper.readInt();
        return { offers, totalItemsFound };
    }
}
