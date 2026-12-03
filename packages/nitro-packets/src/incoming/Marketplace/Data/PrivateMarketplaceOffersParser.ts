// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { GetObjectDataForFlags, GetObjectDataFromWrapper, IMessageDataWrapper, IObjectData } from '@nitrodevco/nitro-api';

/** One private marketplace offer: an offer a seller made to one friend, for credits. */
export interface IPrivateMarketplaceOffer {
    /** `unk_55a2da`: who the offer is for - "Offered to:" in the sent list. */
    recipientUserId: number;
    /** `ownerAvatarId`: who made it - "Offered by:" in the received list. */
    sellerUserId: number;
    offerId: number;
    /** 1 open, 2 sold; anything else shows as expired. */
    status: number;
    /** 1 floor or 2 wall: the limited (3) and usable (4) floor layouts are read as 1. */
    furniType: number;
    furniId: number;
    extraData: string;
    stuffData: IObjectData | undefined;
    price: number;
    /** Not shown by build 116; build 128 shows an open offer's as "Time left: ...". */
    timeLeftMinutes: number;
    averagePrice: number;
    isUsable: boolean;
    isUsed: boolean;
}

/**
 * Build 116's `UnknownClass_d7fa0e` (unchanged in build 128), the parser of both private offer lists: a count, then per offer
 * the recipient, the seller, the offer id, its status and type, the furni type id, the type's body
 * (1 and 4 stuff data, 4 then whether it was used; 2 its extra data; 3 its serial and series size),
 * the price, the time left and the average price. There is no type 5 here: private offers are
 * credits only. A type it does not know ends the parse with the list empty - the parser returns
 * before it keeps what it read, which its `flush` emptied - and the rest of the packet unread.
 */
export const PrivateMarketplaceOffersParser = (wrapper: IMessageDataWrapper): IPrivateMarketplaceOffer[] => {
    const offers: IPrivateMarketplaceOffer[] = [];
    const count = wrapper.readInt();

    for (let i = 0; i < count; i++) {
        const recipientUserId = wrapper.readInt();
        const sellerUserId = wrapper.readInt();
        const offerId = wrapper.readInt();
        const status = wrapper.readInt();
        let furniType = wrapper.readInt();
        const furniId = wrapper.readInt();
        const isUsable = (furniType === 4);
        let isUsed = false;
        let extraData = '';
        let stuffData: IObjectData | undefined;

        switch (furniType) {
            case 1:
            case 4:
                stuffData = GetObjectDataFromWrapper(wrapper);
                isUsed = isUsable && wrapper.readBoolean();
                furniType = 1;
                break;
            case 2:
                extraData = wrapper.readString();
                break;
            case 3:
                stuffData = GetObjectDataForFlags(0);
                stuffData.uniqueNumber = wrapper.readInt();
                stuffData.uniqueSeries = wrapper.readInt();
                furniType = 1;
                break;
            default:
                return [];
        }

        offers.push({
            recipientUserId,
            sellerUserId,
            offerId,
            status,
            furniType,
            furniId,
            extraData,
            stuffData,
            price: wrapper.readInt(),
            timeLeftMinutes: wrapper.readInt(),
            averagePrice: wrapper.readInt(),
            isUsable,
            isUsed,
        });
    }

    return offers;
};
