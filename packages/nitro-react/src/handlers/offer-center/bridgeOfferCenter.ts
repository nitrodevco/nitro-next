/**
 * The offer centre's life: it polls the enabled providers and publishes the callbacks their ad
 * scripts call back on the page. Not a packet listener, hence not a `*Handlers`.
 *
 * The conversion callbacks do nothing, as in Flash.
 */
import { isOfferProviderEnabled, loadOfferProviders, onSponsorPayClose, onSponsorPayLoaded, onSponsorPayOffer, onSupersonicCampaignsReady, onSupersonicPopup } from '#base/commands';
import { offerCenterStore } from '#base/context/offer-center';
import { configBoolean } from '#base/context/system';

/** 30 minutes, in milliseconds. */
const PROVIDER_POLLING_FREQUENCY = 1800000;
/**
 * The SponsorPay popup closes itself this long after its video is shown if the script never does. In
 * milliseconds.
 */
const SPONSOR_PAY_RESET_DELAY = 150000;

export const isOfferCenterEnabled = (): boolean => configBoolean('offers.enabled') && configBoolean('offers.habboclub.enabled');

export const bridgeOfferCenter = () => {
    if (!isOfferCenterEnabled()) return () => {};

    const callbacks: string[] = [];

    const addCallback = (name: string, callback: (...args: string[]) => void) => {
        Reflect.set(globalThis, name, callback);
        callbacks.push(name);
    };

    if (isOfferProviderEnabled('supersonic')) {
        addCallback('supersonicAdsOnCampaignsReady', count => onSupersonicCampaignsReady(count));
        addCallback('supersonicAdsOnCampaignCompleted', () => {});
        addCallback('supersonicAdsOnCampaignOpen', () => onSupersonicPopup(true));
        addCallback('supersonicAdsOnCampaignClose', () => onSupersonicPopup(false));
    }

    if (isOfferProviderEnabled('sponsorpay')) {
        addCallback('sponsorPayLoaded', () => onSponsorPayLoaded());
        addCallback('sponsorPayOnStart', () => onSponsorPayOffer(true));
        addCallback('sponsorPayNoOffers', () => onSponsorPayOffer(false));
        addCallback('sponsorPayOnClose', () => onSponsorPayClose());
        addCallback('sponsorPayOnConversion', () => {});
    }

    let resetTimer: ReturnType<typeof setTimeout> | undefined = undefined;

    const stopResetTimer = () => {
        if (resetTimer !== undefined) clearTimeout(resetTimer);

        resetTimer = undefined;
    };

    // Showing a video restarts the popup's reset timer; the popup closing stops it.
    const unsubscribe = offerCenterStore.subscribe((state, previous) => {
        if (state.sponsorPay.videoShown !== previous.sponsorPay.videoShown) {
            stopResetTimer();
            resetTimer = setTimeout(() => {
                resetTimer = undefined;
                onSponsorPayClose();
            }, SPONSOR_PAY_RESET_DELAY);
        } else if (!state.sponsorPay.showingPopup && previous.sponsorPay.showingPopup) {
            stopResetTimer();
        }
    });

    const pollTimer = setInterval(loadOfferProviders, PROVIDER_POLLING_FREQUENCY);

    loadOfferProviders();

    return () => {
        clearInterval(pollTimer);
        stopResetTimer();
        unsubscribe();

        for (const name of callbacks) Reflect.deleteProperty(globalThis, name);

        offerCenterStore.getState().resetOfferCenter();
    };
};
