/**
 * Renting a rentable furni again, or buying it out (`RentConfirmationWindow`), opened from the
 * infostand (with the room object id) and the inventory (with the strip id). `offer` is the server's
 * `FurniRentOrBuyoutOfferMessage` for `request`: the window is built only once that arrives, and
 * `close()` takes both down.
 *
 * Flash's third, catalogue mode is not carried, as no caller there uses it.
 */
import { IFurnitureData } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

export const RENT_CONFIRMATION_MODE_INFOSTAND = 1;
export const RENT_CONFIRMATION_MODE_INVENTORY = 2;

export interface CatalogRentRequest {
    readonly furniData: IFurnitureData;
    readonly isBuyout: boolean;
    /** -1 unless opened from the infostand. */
    readonly objectId: number;
    /** -1 unless opened from the inventory. */
    readonly stripId: number;
    readonly mode: number;
}

export interface CatalogRentOffer {
    /** The offer's own buyout flag, which picks the window's caption and button. */
    readonly isBuyout: boolean;
    readonly priceInCredits: number;
    readonly priceInActivityPoints: number;
    readonly activityPointType: number;
}

type State = {
    rentRequest: CatalogRentRequest | undefined;
    rentOffer: CatalogRentOffer | undefined;
};

type Actions = {
    setRentRequest: (rentRequest: CatalogRentRequest | undefined) => void;
    setRentOffer: (rentOffer: CatalogRentOffer | undefined) => void;
};

export const CatalogRentSliceInitialState: State = {
    rentRequest: undefined,
    rentOffer: undefined,
};

export type CatalogRentSlice = State & Actions;

export const createCatalogRentSlice: StateCreator<CatalogRentSlice, [], [], CatalogRentSlice> = set => ({
    ...CatalogRentSliceInitialState,
    setRentRequest: rentRequest => set({ rentRequest, rentOffer: undefined }),
    setRentOffer: rentOffer => set({ rentOffer }),
});
