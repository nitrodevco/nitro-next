/**
 * The offer centre's behaviour (`OfferCenter`) and its Supersonic and SponsorPay providers, whose
 * state is `offerCenterStore`.
 *
 * A provider is a script on the hotel's web page: the same global functions are called by the same
 * names as in Flash, and a function the page does not have throws, which each provider catches and
 * logs. `offers.supersonic.enabled` alone enables Supersonic, and a non-empty
 * `offers.sponsorpay.appid` enables SponsorPay.
 *
 * The SuperSaver video ads (`VideoOfferManager`) are left out: Flash only ever sets their `enabled`
 * flag to `false`, so they are never shown.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';

import { OFFER_PROVIDERS, offerCenterStore, OfferProviderName } from '#base/context/offer-center';
import { configBoolean, configString, systemStore } from '#base/context/system';
import { callPageFunction } from '#base/utils';

/** `offers.sponsorpay.appid`, the argument of `SponsorPay.loadIntegration`. */
const getSponsorPayAppId = (): string => {
    return configString('offers.sponsorpay.appid');
};

/** A page to call into. */
const externalInterfaceAvailable = (): boolean => (typeof window !== 'undefined');

const supersonicEnabled = (): boolean => (configBoolean('offers.supersonic.enabled')) && externalInterfaceAvailable();

const sponsorPayEnabled = (): boolean => (getSponsorPayAppId() !== '') && externalInterfaceAvailable();

export const isOfferProviderEnabled = (provider: OfferProviderName): boolean => ((provider === 'supersonic') ? supersonicEnabled() : sponsorPayEnabled());

/** Tells the extension about the first enabled provider with a video. */
export const updateOfferVideoStatus = () => {
    const state = offerCenterStore.getState();
    const provider = OFFER_PROVIDERS.find(name => isOfferProviderEnabled(name) && ((name === 'supersonic') ? (state.supersonic.offerCount > 0) : state.sponsorPay.videoAvailable)) ?? null;

    state.setVideoStatus(provider, provider !== null);
};

const loadSupersonic = () => {
    if (!supersonicEnabled() || offerCenterStore.getState().supersonic.loaded) return;

    try {
        callPageFunction('supersonicAdsLoadCampaigns');
        offerCenterStore.getState().setSupersonic({ loaded: true });
    } catch (error) {
        NitroLogger.log(`External interface not working. Could not call supersonicAdsLoadCampaigns: ${error}`);
    }
};

/** The integration is in; the page is asked to fetch an offer in the background. */
export const onSponsorPayLoaded = () => {
    const { sponsorPay, setSponsorPay } = offerCenterStore.getState();

    if (sponsorPay.showingPopup) return;

    setSponsorPay({ videoAvailable: false });

    try {
        if (externalInterfaceAvailable()) callPageFunction('SponsorPay.backgroundLoad');
        else NitroLogger.log('External interface not available. Could not call SponsorPay.backgroundLoad.');
    } catch (error) {
        NitroLogger.log(`External interface not working. Could not call SponsorPay.backgroundLoad: ${error}`);
    }
};

const loadSponsorPay = () => {
    if (offerCenterStore.getState().sponsorPay.loaded) {
        onSponsorPayLoaded();

        return;
    }

    if (!sponsorPayEnabled()) return;

    try {
        callPageFunction('SponsorPay.loadIntegration', getSponsorPayAppId());
        offerCenterStore.getState().setSponsorPay({ loaded: true });
    } catch (error) {
        NitroLogger.log(`External interface not working. Could not call SponsorPay.loadIntegration: ${error}`);
    }
};

export const loadOfferProviders = () => {
    if (supersonicEnabled()) loadSupersonic();
    if (sponsorPayEnabled()) loadSponsorPay();
};

/** The page script's `supersonicAdsOnCampaignsReady(count)`. */
export const onSupersonicCampaignsReady = (count: string) => {
    offerCenterStore.getState().setSupersonic({ offerCount: Math.trunc(Number(count)) || 0 });
    updateOfferVideoStatus();
};

export const onSupersonicPopup = (showingPopup: boolean) => {
    offerCenterStore.getState().setSupersonic({ showingPopup });
    updateOfferVideoStatus();
};

/** An offer is ready, or there is none. */
export const onSponsorPayOffer = (videoAvailable: boolean) => {
    offerCenterStore.getState().setSponsorPay({ videoAvailable });
    updateOfferVideoStatus();
};

/** The popup is gone and a new offer is fetched. The 150 second reset timer runs this too. */
export const onSponsorPayClose = () => {
    offerCenterStore.getState().setSponsorPay({ showingPopup: false });

    try {
        if (externalInterfaceAvailable()) callPageFunction('SponsorPay.backgroundLoad');
        else NitroLogger.log('External interface not available. Could not call SponsorPay.backgroundLoad.');
    } catch (error) {
        NitroLogger.log(`External interface not working. Could not call SponsorPay.backgroundLoad: ${error}`);
    } finally {
        updateOfferVideoStatus();
    }
};

/**
 * The picked provider plays its video: Supersonic uses up one campaign; SponsorPay puts its popup
 * up, and `bridgeOfferCenter` starts the reset timer.
 */
export const showOfferVideo = () => {
    const { activeProvider, supersonic, sponsorPay, setSupersonic, setSponsorPay } = offerCenterStore.getState();

    if (activeProvider === 'supersonic') {
        if (!supersonicEnabled() || (supersonic.offerCount <= 0)) return;

        try {
            callPageFunction('supersonicAdsCamapaignEngage');
            setSupersonic({ offerCount: supersonic.offerCount - 1 });
        } catch (error) {
            NitroLogger.log(`External interface not working. Could not call supersonicAdsCamapaignEngage: ${error}`);
        }

        return;
    }

    if (activeProvider === 'sponsorpay') {
        if (!sponsorPay.loaded || !sponsorPayEnabled()) return;

        try {
            callPageFunction('SponsorPay.showVideo');
            setSponsorPay({ showingPopup: true, videoShown: sponsorPay.videoShown + 1 });
            updateOfferVideoStatus();
        } catch (error) {
            NitroLogger.log(`External interface not working. Could not call SponsorPay.showVideo: ${error}`);
        }
    }
};

/**
 * Opens the `offer_center` window with its list built now. Nothing calls this in Flash, where the
 * toolbar's `OfferExtension` is never constructed.
 */
export const showOfferRewards = () => {
    offerCenterStore.getState().stampOfferRewards(new Date().toLocaleString());
    systemStore.getState().showWindow('offer_center');
};
