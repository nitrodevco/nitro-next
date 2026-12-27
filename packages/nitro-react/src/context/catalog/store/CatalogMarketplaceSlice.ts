/**
 * The catalogue's marketplace (`MarketPlaceLogic`): what it keeps between packets, and the
 * `MarketplaceConfirmationDialog` on show.
 *
 * - `marketplaceOffersSerial` and `marketplaceOwnOffersSerial` count the lists received, and the
 *   widgets react to a change as Flash's do to `listUpdatedNotify`.
 * - The private offer list is from Habbo's JavaScript client. Each change that would have it render
 *   again counts `marketplacePrivateRenderSerial`, as the row button a confirmation was opened from
 *   is gone once it moves on. Only `catalogMarketplaceCommands` write this part, and they hold its
 *   timers.
 *
 * `resetCatalog` does not reset this slice, as Flash's logic survives a republished catalogue.
 */
import { IPrivateMarketplaceOffer } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { MARKETPLACE_OFFER_SOURCE_ALL, MarketplaceItemStats, MarketplaceOfferData, PrivateMarketplaceDirection } from '#base/utils';

/** The last search's arguments, kept for `refreshOffers`. */
export interface MarketplaceSearch {
    minPrice: number;
    maxPrice: number;
    searchString: string;
    sortType: number;
    combineUniques: boolean;
    offerSource: number;
}

export interface MarketplaceConfirmation {
    type: number;
    offer: MarketplaceOfferData;
    /**
     * The private list's render serial when it opened, and its buy button buys the private offer
     * instead; `undefined` for a public offer.
     */
    privateListSerial?: number;
}

/**
 * What a private list's request waits under: an offer's buy or take back by the offer's id, the
 * recall of every sent offer by `'all'`.
 */
export type PrivateMarketplacePendingKey = number | 'all';

/** A waiting request without its timer: the request, and the list it was sent from. */
export interface PrivateMarketplacePending {
    key: PrivateMarketplacePendingKey;
    direction: PrivateMarketplaceDirection;
}

/** The private list's state whose change `render()`s it: the commands change it together. */
type MarketplacePrivateList = Pick<State, 'marketplacePrivateOpen' | 'marketplacePrivateDirection' | 'marketplacePrivateOffers' | 'marketplacePrivateLoadFailed' | 'marketplacePrivatePending' | 'marketplacePrivateQuery' | 'marketplacePrivateSort'>;

type State = {
    marketplaceOffers: MarketplaceOfferData[] | undefined;
    marketplaceTotalItemsFound: number;
    marketplaceOffersSerial: number;
    marketplaceOwnOffers: MarketplaceOfferData[] | undefined;
    marketplaceOwnOffersSerial: number;
    marketplaceCreditsWaiting: number;
    marketplaceOwnOffersCategory: number;
    marketplacePendingClearCategory: number;
    marketplaceAveragePricePeriod: number;
    marketplaceStatsCategory: number;
    marketplaceStatsFurniTypeId: number;
    marketplaceItemStats: MarketplaceItemStats | undefined;
    marketplaceSearch: MarketplaceSearch;
    marketplaceConfirmation: MarketplaceConfirmation | undefined;
    marketplacePrivateOpen: boolean;
    marketplacePrivateDirection: PrivateMarketplaceDirection;
    marketplacePrivateOffers: readonly IPrivateMarketplaceOffer[] | undefined;
    marketplacePrivateLoadFailed: boolean;
    marketplacePrivatePending: readonly PrivateMarketplacePending[];
    /** The search, trimmed and in lower case; `''` lists every offer. */
    marketplacePrivateQuery: string;
    /** 0 is the "Sort by:" entry, unsorted; 1 the dearest first, 2 the cheapest. */
    marketplacePrivateSort: number;
    marketplacePrivateRenderSerial: number;
};

type Actions = {
    setMarketplaceOffers: (offers: MarketplaceOfferData[], totalItemsFound: number) => void;
    /** A change to the held list that the widgets are told of (buy results 2 and 3). */
    updateMarketplaceOffers: (offers: MarketplaceOfferData[]) => void;
    setMarketplaceOwnOffers: (offers: MarketplaceOfferData[], creditsWaiting: number) => void;
    /** The offers leave the own list without a new one arriving. */
    removeMarketplaceOwnOffers: (offerIds: readonly number[]) => void;
    setMarketplaceOwnOffersCategory: (category: number) => void;
    setMarketplacePendingClearCategory: (category: number) => void;
    setMarketplaceAveragePricePeriod: (period: number) => void;
    /** Which furni the next stats are for. */
    setMarketplaceStatsRequest: (category: number, furniTypeId: number) => void;
    setMarketplaceItemStats: (stats: MarketplaceItemStats) => void;
    setMarketplaceSearch: (search: MarketplaceSearch) => void;
    setMarketplaceConfirmation: (confirmation: MarketplaceConfirmation | undefined) => void;
    /** A change to the private list that renders it again: the serial counts on. */
    setMarketplacePrivateList: (update: Partial<MarketplacePrivateList>) => void;
    /** Renders nothing, as in Flash (the button is disabled in place). */
    setMarketplacePrivatePending: (pending: readonly PrivateMarketplacePending[]) => void;
};

export const CatalogMarketplaceSliceInitialState: State = {
    marketplaceOffers: undefined,
    marketplaceTotalItemsFound: 0,
    marketplaceOffersSerial: 0,
    marketplaceOwnOffers: undefined,
    marketplaceOwnOffersSerial: 0,
    marketplaceCreditsWaiting: 0,
    marketplaceOwnOffersCategory: 1,
    marketplacePendingClearCategory: 0,
    marketplaceAveragePricePeriod: -1,
    marketplaceStatsCategory: 0,
    marketplaceStatsFurniTypeId: 0,
    marketplaceItemStats: undefined,
    marketplaceSearch: { minPrice: 0, maxPrice: 0, searchString: '', sortType: -1, combineUniques: true, offerSource: MARKETPLACE_OFFER_SOURCE_ALL },
    marketplaceConfirmation: undefined,
    marketplacePrivateOpen: false,
    marketplacePrivateDirection: 'received',
    marketplacePrivateOffers: undefined,
    marketplacePrivateLoadFailed: false,
    marketplacePrivatePending: [],
    marketplacePrivateQuery: '',
    marketplacePrivateSort: 0,
    marketplacePrivateRenderSerial: 0,
};

export type CatalogMarketplaceSlice = State & Actions;

export const createCatalogMarketplaceSlice: StateCreator<CatalogMarketplaceSlice, [], [], CatalogMarketplaceSlice> = set => ({
    ...CatalogMarketplaceSliceInitialState,
    setMarketplaceOffers: (marketplaceOffers, marketplaceTotalItemsFound) => set(x => ({ marketplaceOffers, marketplaceTotalItemsFound, marketplaceOffersSerial: x.marketplaceOffersSerial + 1 })),
    updateMarketplaceOffers: marketplaceOffers => set(x => ({ marketplaceOffers, marketplaceOffersSerial: x.marketplaceOffersSerial + 1 })),
    setMarketplaceOwnOffers: (marketplaceOwnOffers, marketplaceCreditsWaiting) => set(x => ({ marketplaceOwnOffers, marketplaceCreditsWaiting, marketplaceOwnOffersSerial: x.marketplaceOwnOffersSerial + 1 })),
    removeMarketplaceOwnOffers: offerIds => set((x) => {
        if (!x.marketplaceOwnOffers || !offerIds.length) return x;

        const removed = new Set(offerIds);

        return { marketplaceOwnOffers: x.marketplaceOwnOffers.filter(offer => !removed.has(offer.offerId)) };
    }),
    setMarketplaceOwnOffersCategory: marketplaceOwnOffersCategory => set({ marketplaceOwnOffersCategory }),
    setMarketplacePendingClearCategory: marketplacePendingClearCategory => set({ marketplacePendingClearCategory }),
    setMarketplaceAveragePricePeriod: marketplaceAveragePricePeriod => set({ marketplaceAveragePricePeriod }),
    setMarketplaceStatsRequest: (marketplaceStatsCategory, marketplaceStatsFurniTypeId) => set({ marketplaceStatsCategory, marketplaceStatsFurniTypeId }),
    setMarketplaceItemStats: marketplaceItemStats => set({ marketplaceItemStats }),
    setMarketplaceSearch: marketplaceSearch => set({ marketplaceSearch }),
    setMarketplaceConfirmation: marketplaceConfirmation => set({ marketplaceConfirmation }),
    setMarketplacePrivateList: update => set(x => ({ ...update, marketplacePrivateRenderSerial: x.marketplacePrivateRenderSerial + 1 })),
    setMarketplacePrivatePending: marketplacePrivatePending => set({ marketplacePrivatePending }),
});
