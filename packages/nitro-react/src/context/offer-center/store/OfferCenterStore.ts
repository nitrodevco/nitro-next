/**
 * The offer centre (`OfferCenter`) as plain state: the rewards the server delivered
 * (`OfferRewardDeliveredMessage`, newest first), the fields of its two video offer providers,
 * Supersonic and SponsorPay, the provider last picked and what the offer extension was last told.
 *
 * The providers are page scripts the hotel's web page embeds (`supersonicAds*`, `SponsorPay.*`):
 * `offerCenterCommands` calls them and `bridgeOfferCenter` installs the callbacks they answer on. A
 * page without them never reports a campaign, so no provider has a video and the club centre's video
 * button stays hidden, as in Flash.
 *
 * An app-wide singleton: it lives from the club centre's setup (when `offers.enabled` and
 * `offers.habboclub.enabled`) to logout.
 */
import { createStore } from 'zustand';

/** An offer reward, plus the time its row was built. */
export interface OfferReward {
    name: string;
    /** `s` floor furni, `i` wall furni, `e` effect, `h` club. */
    contentType: string;
    classId: number;
    /** `reward_date`'s caption: when the reward list last built this row. */
    rowDate: string;
}

export interface SupersonicProviderState {
    loaded: boolean;
    /** Campaigns the page script reported, less the ones shown. */
    offerCount: number;
    showingPopup: boolean;
}

export interface SponsorPayProviderState {
    loaded: boolean;
    /** The page script reported an offer. */
    videoAvailable: boolean;
    showingPopup: boolean;
    /** Counts `showVideo` calls: each one restarts the provider's 150 second reset timer. */
    videoShown: number;
}

/** In the order the next provider is tried. */
export type OfferProviderName = 'supersonic' | 'sponsorpay';

export const OFFER_PROVIDERS: readonly OfferProviderName[] = [ 'supersonic', 'sponsorpay' ];

type State = {
    /** Newest first. */
    rewards: OfferReward[];
    /** The provider last picked, `null` for none. */
    activeProvider: OfferProviderName | null;
    /** What the offer extension was last told. */
    videoAvailable: boolean;
    supersonic: SupersonicProviderState;
    sponsorPay: SponsorPayProviderState;
};

type Actions = {
    /** Added at the front, the row stamped with `rowDate` when the list is up, unstamped otherwise. */
    addOfferReward: (name: string, contentType: string, classId: number, rowDate: string) => void;
    /** Every row is rebuilt, so every row is stamped `rowDate`. */
    stampOfferRewards: (rowDate: string) => void;
    setSupersonic: (state: Partial<SupersonicProviderState>) => void;
    setSponsorPay: (state: Partial<SponsorPayProviderState>) => void;
    setVideoStatus: (activeProvider: OfferProviderName | null, videoAvailable: boolean) => void;
    /** For logout. */
    resetOfferCenter: () => void;
};

export const OfferCenterInitialState: State = {
    rewards: [],
    activeProvider: null,
    videoAvailable: false,
    supersonic: { loaded: false, offerCount: 0, showingPopup: false },
    sponsorPay: { loaded: false, videoAvailable: false, showingPopup: false, videoShown: 0 },
};

export type OfferCenterStore = State & Actions;

export const createOfferCenterStore = () => createStore<OfferCenterStore>()(set => ({
    ...structuredClone(OfferCenterInitialState),
    addOfferReward: (name, contentType, classId, rowDate) => set(x => ({ rewards: [ { name, contentType, classId, rowDate }, ...x.rewards ] })),
    stampOfferRewards: rowDate => set(x => ({ rewards: x.rewards.map(reward => ({ ...reward, rowDate })) })),
    setSupersonic: state => set(x => ({ supersonic: { ...x.supersonic, ...state } })),
    setSponsorPay: state => set(x => ({ sponsorPay: { ...x.sponsorPay, ...state } })),
    setVideoStatus: (activeProvider, videoAvailable) => set({ activeProvider, videoAvailable }),
    resetOfferCenter: () => set(structuredClone(OfferCenterInitialState)),
}));

export const offerCenterStore = createOfferCenterStore();

/** The picked provider has its popup up. */
export const getOfferCenterShowingVideo = (state: State): boolean => {
    if (state.activeProvider === 'supersonic') return state.supersonic.showingPopup;
    if (state.activeProvider === 'sponsorpay') return state.sponsorPay.showingPopup;

    return false;
};
