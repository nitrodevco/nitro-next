import { IObjectData } from '@nitrodevco/nitro-api';

export interface IMarketPlaceOffersOffer {
    offerId: number;
    furniId: number;
    /**
     * 1 floor, 2 wall (the parsers fold the limited (3) and usable (4) floor layouts into 1), or 5,
     * an emerald (NFT) offer, which keeps its type.
     */
    furniType: number;
    extraData: string;
    stuffData?: IObjectData;
    price: number;
    status: number;
    timeLeftMinutes: number;
    averagePrice: number;
    offerCount: number;
    statusTime?: number;
    isUsable?: boolean;
    isUsed?: boolean;
    /** An emerald offer's product code: the furni's class name. */
    productCode?: string;
    /** An emerald offer's furni kind, 1 floor or 2 wall. */
    nftFurniKind?: number;
}
