/**
 * The catalogue's marketplace - what Flash's `catalog/marketplace/MarketPlaceLogic` keeps between
 * packets: the last search's offers and hit count (`_latestOffers`, `§_-hu§`), the own offers of
 * the category last asked for (`_latestOwnOffers`, `§_-v1d§`) with the credits waiting
 * (`§_-vI§`), the average price period from `MarketplaceConfiguration` (`§_-pH§`), the stats of the
 * furni last asked about (`§_-J2K§`, and `§_-F2C§` / `§_-G11§`, which furni that was), the
 * category a clear is pending for (`§_-G3§`), the last search's arguments (`refreshOffers` repeats
 * them) and the `MarketplaceConfirmationDialog` on show.
 *
 * `IMarketPlaceVisualization.listUpdatedNotify` is a serial here: `marketplaceOffersSerial` and
 * `marketplaceOwnOffersSerial` count the lists received, and the widgets react to a change the
 * way Flash's do to the call (the public widget closes its details view). `removeOfferIds` is the
 * own list losing those offers.
 *
 * Build 116's `MarketPlaceLogic` also holds the private offer list (`_latestOffers2`, an
 * `UnknownClass_7924a9`): whether its window is up in a private page (`unk_34fdd3`), which list it
 * shows (`_direction`), the offers of the last list (`_offers`, `undefined` while one is asked for),
 * whether the asking failed (`unk_45d8da`) and the requests waiting for their answer (`obf_Y2o`; their
 * timers, and the list's, are `catalogMarketplaceCommands`'). Build 128's list adds the search it
 * filters by (`_query`) and the price order its window's `price_sort` picks, and its requests include
 * the recall of every sent offer. Each change that would have the list `render()` again counts
 * `marketplacePrivateRenderSerial`: a row's button a confirmation was opened from is gone once it
 * moves on. Only those commands write this part.
 *
 * Flash's logic lives as long as the catalogue component and survives a republished catalogue
 * (`HabboCatalog.reset` leaves it alone), so `resetCatalog` does not reset this slice.
 */
import { IPrivateMarketplaceOffer } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { MARKETPLACE_OFFER_SOURCE_ALL, MarketplaceItemStats, MarketplaceOfferData, PrivateMarketplaceDirection } from '#base/utils';

/** `MarketPlaceLogic.requestOffers`' arguments, kept for `refreshOffers` - build 116's with the offer source (`_catalog22`). */
export interface MarketplaceSearch {
    minPrice: number;
    maxPrice: number;
    searchString: string;
    sortType: number;
    combineUniques: boolean;
    offerSource: number;
}

/** `MarketplaceConfirmationDialog.showConfirmation(type, offer)`. */
export interface MarketplaceConfirmation {
    type: number;
    offer: MarketplaceOfferData;
    /**
     * Build 116's third argument, the callback a private offer's buy hands it
     * (`UnknownClass_7924a9.unk_4991f1`): the private list's render serial when it opened, and its
     * buy button buys the private offer instead. `undefined` for a public offer.
     */
    privateListSerial?: number;
}

/**
 * What a private list's request waits for its answer under (`obf_Y2o`'s keys): an offer's buy or take
 * back by the offer's id, build 128's recall of every sent offer by `'all'`.
 */
export type PrivateMarketplacePendingKey = number | 'all';

/** One of `obf_Y2o`'s entries without its timer: the request, and the list it was sent from. */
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
    /** `_query`: the search, trimmed and in lower case; `''` lists every offer. */
    marketplacePrivateQuery: string;
    /** `price_sort.selection`: 0 its "Sort by:" entry, unsorted; 1 the dearest first, 2 the cheapest. */
    marketplacePrivateSort: number;
    marketplacePrivateRenderSerial: number;
};

type Actions = {
    /** `onOffers`: the new list replaces the old, and the widgets are told. */
    setMarketplaceOffers: (offers: MarketplaceOfferData[], totalItemsFound: number) => void;
    /** A change to the held list the widgets are told of (`onBuyResult` 2 and 3). */
    updateMarketplaceOffers: (offers: MarketplaceOfferData[]) => void;
    /** `onOwnOffers`. */
    setMarketplaceOwnOffers: (offers: MarketplaceOfferData[], creditsWaiting: number) => void;
    /** `removeOfferIds` after a cancel, a recall or a clear: the offers leave the own list without a new one arriving. */
    removeMarketplaceOwnOffers: (offerIds: readonly number[]) => void;
    setMarketplaceOwnOffersCategory: (category: number) => void;
    setMarketplacePendingClearCategory: (category: number) => void;
    setMarketplaceAveragePricePeriod: (period: number) => void;
    /** `requestItemStats`: which furni the next stats are for. */
    setMarketplaceStatsRequest: (category: number, furniTypeId: number) => void;
    setMarketplaceItemStats: (stats: MarketplaceItemStats) => void;
    setMarketplaceSearch: (search: MarketplaceSearch) => void;
    setMarketplaceConfirmation: (confirmation: MarketplaceConfirmation | undefined) => void;
    /** A change to the private list that `render()`s it: the serial counts on. */
    setMarketplacePrivateList: (update: Partial<MarketplacePrivateList>) => void;
    /** A request waited for or let go, which renders nothing in Flash (the button is disabled in place). */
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
