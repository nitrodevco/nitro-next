/**
 * Habbo Club in the catalogue: the club offers and purchase confirmation, the extend offer, the club
 * gifts, the VIP benefits window and the club centre (`HabboClubCenter`).
 *
 * - `clubOffers`: sorted by months, the one VIP offer marked `upgradeHcPeriodToVip`. Each buy widget
 *   filters them itself by its own `isGift` promotion list.
 * - `vipPurchasePageName`: the page to reopen once a purchase has rebuilt the catalogue. In practice
 *   it is only cleared, as the one Flash caller that sets it is wired to no window.
 * - The payday breakdown bubble is the club centre view's own state and goes with the view.
 *
 * Flash's club controllers outlive `HabboCatalog.reset()`, so `resetCatalog` leaves this slice
 * alone.
 */
import { IPurchasableOffer } from '@nitrodevco/nitro-api';
import { IClubGiftData, IClubOfferData, IClubOfferExtendData, IScrKickbackData } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/**
 * The sources `GetClubOffersComposer` is sent with: club buy, VIP buy or gift, the club centre and
 * loyalty VIP buy.
 */
export const CLUB_OFFERS_SOURCE_CLUB_BUY = 0;
export const CLUB_OFFERS_SOURCE_VIP_BUY = 1;
export const CLUB_OFFERS_SOURCE_VIP_GIFT = 2;
export const CLUB_OFFERS_SOURCE_CLUB_CENTER = 3;
export const CLUB_OFFERS_SOURCE_LOYALTY_VIP_BUY = 6;

/** The sources whose offers the club buy pages take. */
export const CLUB_BUY_OFFER_SOURCES: readonly number[] = [ CLUB_OFFERS_SOURCE_CLUB_BUY, CLUB_OFFERS_SOURCE_VIP_BUY, CLUB_OFFERS_SOURCE_VIP_GIFT, CLUB_OFFERS_SOURCE_LOYALTY_VIP_BUY ];

/** In milliseconds; the data is asked for again at most this often. */
export const CLUB_CENTER_DATA_UPDATE_INTERVAL = 10000;

export interface ClubBuyOfferData extends IClubOfferData {
    readonly upgradeHcPeriodToVip: boolean;
}

export interface ClubBuyConfirmation {
    readonly offer: ClubBuyOfferData;
    readonly pageId: number;
}

/** The gifts as page offers, and each one's `ClubGiftData`. */
export interface ClubGiftInfo {
    readonly daysUntilNextGift: number;
    readonly giftsAvailable: number;
    readonly offers: readonly IPurchasableOffer[];
    readonly giftData: ReadonlyMap<number, IClubGiftData>;
}

type State = {
    /** `undefined` from the moment a widget asks until the answer. */
    clubOffers: readonly ClubBuyOfferData[] | undefined;
    clubBuyConfirmation: ClubBuyConfirmation | undefined;
    clubExtendOffer: IClubOfferExtendData | undefined;
    /** `undefined` until the first `ClubGiftInfoMessage`. */
    clubGiftInfo: ClubGiftInfo | undefined;
    clubGiftConfirmation: IPurchasableOffer | undefined;
    vipBenefitsVisible: boolean;
    vipPurchasePageName: string | undefined;
    clubKickbackData: IScrKickbackData | undefined;
    clubCenterGiftsAvailable: number;
    clubBadgeId: string | undefined;
    /** The data was asked for and has not arrived. */
    clubCenterUpdating: boolean;
    /** `getTimer()` when the kickback data last arrived. */
    clubCenterUpdatedAt: number;
};

type Actions = {
    setClubOffers: (clubOffers: readonly ClubBuyOfferData[] | undefined) => void;
    setClubBuyConfirmation: (clubBuyConfirmation: ClubBuyConfirmation | undefined) => void;
    setClubExtendOffer: (clubExtendOffer: IClubOfferExtendData | undefined) => void;
    setClubGiftInfo: (clubGiftInfo: ClubGiftInfo) => void;
    consumeClubGift: () => void;
    setClubGiftConfirmation: (clubGiftConfirmation: IPurchasableOffer | undefined) => void;
    setVipBenefitsVisible: (vipBenefitsVisible: boolean) => void;
    setVipPurchasePageName: (vipPurchasePageName: string | undefined) => void;
    setClubKickbackData: (clubKickbackData: IScrKickbackData, updatedAt: number) => void;
    setClubCenterGiftsAvailable: (clubCenterGiftsAvailable: number) => void;
    setClubBadgeId: (clubBadgeId: string | undefined) => void;
    setClubCenterUpdating: (clubCenterUpdating: boolean) => void;
};

export const CatalogClubSliceInitialState: State = {
    clubOffers: undefined,
    clubBuyConfirmation: undefined,
    clubExtendOffer: undefined,
    clubGiftInfo: undefined,
    clubGiftConfirmation: undefined,
    vipBenefitsVisible: false,
    vipPurchasePageName: undefined,
    clubKickbackData: undefined,
    clubCenterGiftsAvailable: 0,
    clubBadgeId: undefined,
    clubCenterUpdating: false,
    clubCenterUpdatedAt: -10000,
};

export type CatalogClubSlice = State & Actions;

export const createCatalogClubSlice: StateCreator<CatalogClubSlice, [], [], CatalogClubSlice> = set => ({
    ...CatalogClubSliceInitialState,
    setClubOffers: clubOffers => set({ clubOffers }),
    setClubBuyConfirmation: clubBuyConfirmation => set({ clubBuyConfirmation }),
    setClubExtendOffer: clubExtendOffer => set({ clubExtendOffer }),
    setClubGiftInfo: clubGiftInfo => set({ clubGiftInfo }),
    consumeClubGift: () => set(x => (x.clubGiftInfo ? { clubGiftInfo: { ...x.clubGiftInfo, giftsAvailable: x.clubGiftInfo.giftsAvailable - 1 } } : {})),
    setClubGiftConfirmation: clubGiftConfirmation => set({ clubGiftConfirmation }),
    setVipBenefitsVisible: vipBenefitsVisible => set({ vipBenefitsVisible }),
    setVipPurchasePageName: vipPurchasePageName => set({ vipPurchasePageName }),
    setClubKickbackData: (clubKickbackData, updatedAt) => set({ clubKickbackData, clubCenterUpdating: false, clubCenterUpdatedAt: updatedAt }),
    setClubCenterGiftsAvailable: clubCenterGiftsAvailable => set({ clubCenterGiftsAvailable }),
    setClubBadgeId: clubBadgeId => set({ clubBadgeId }),
    setClubCenterUpdating: clubCenterUpdating => set({ clubCenterUpdating }),
});
