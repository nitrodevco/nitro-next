/**
 * Habbo Club in the catalogue and the club centre (`ClubBuyController`, `ClubExtendController`,
 * `ClubGiftController`, `HabboClubCenter`). The catalogue store is window-scoped, so each function
 * takes it.
 *
 * As in Flash, the VIP purchase page name (`vipPurchasePageName`) is forgotten and read but never
 * remembered, as nothing calls what remembers it. So `doNotCloseAfterVipPurchase` is left out: its
 * flag would always be false.
 *
 * Unlike Flash, a catalogue never opened is not initialised before an extension offer: it is built
 * when its window opens (`CatalogComponent`).
 */
import { IActivePage, ICatalogNode } from '@nitrodevco/nitro-api';
import { EventLogComposer, GetBadgesComposer, GetClubGiftInfoComposer, GetClubOffersComposer, GetHabboClubExtendOfferComposer, IClubOfferExtendData, PurchaseBasicMembershipExtensionComposer, PurchaseFromCatalogComposer, PurchaseVipMembershipExtensionComposer, ScrGetKickbackInfoComposer, SelectClubGiftComposer } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { CatalogStore, CLUB_CENTER_DATA_UPDATE_INTERVAL, CLUB_OFFERS_SOURCE_CLUB_CENTER, ClubBuyOfferData } from '#base/context/catalog';
import { Send } from '#base/context/communication';
import { configBoolean, configString, systemStore, translate as t } from '#base/context/system';
import { getPurseClubType, userStore } from '#base/context/user';
import { clubBuyOfferAsPurchasableOffer, openWebPage } from '#base/utils';

import { openClientLink } from '../system/clientLinkCommands';
import { showPurchaseConfirmation } from './catalogCommands';
import { openCatalogExternalLink } from './catalogLinkCommands';
import { resetPlacedOfferData } from './catalogPlacementCommands';
import { purchaseWillBeGift } from './catalogPurchaseFlowCommands';

type CatalogStoreApi = StoreApi<CatalogStore>;

/** The first node below the root that matches. */
const findCatalogNode = (node: ICatalogNode | undefined, match: (node: ICatalogNode) => boolean, isRoot: boolean = true): ICatalogNode | undefined => {
    if (!node) return undefined;

    if (!isRoot && match(node)) return node;

    for (const child of node.children) {
        const found = findCatalogNode(child, match, false);

        if (found) return found;
    }

    return undefined;
};

/** A confirm whose OK opens the web shop (`web.shop.relativeUrl`). Either answer clears a dropped offer. */
export const showNotEnoughCreditsAlert = () => {
    systemStore.getState().showConfirm(t('catalog.alert.notenough.title'), t('catalog.alert.notenough.credits.description'), () => openCreditsHabblet(), { onClose: () => resetPlacedOfferData() });
};

/** In a new tab. */
export const openCreditsHabblet = () => openWebPage(configString('web.shop.relativeUrl'));

/**
 * Duckets get a confirm whose OK follows `link.format.duckets`, any other currency a plain alert.
 * Closing either clears a dropped offer.
 */
export const showNotEnoughActivityPointsAlert = (type: number) => {
    const { showAlert, showConfirm } = systemStore.getState();
    // The config value names the currency's text key (its `${...}` filled in), which is then
    // localized.
    const nameKey = configString(`activitypoint.name.${type}`);
    const currencyname = t(nameKey, nameKey);
    const title = t('catalog.alert.notenough.activitypoints.title', '', { currencyname });
    const description = t('catalog.alert.notenough.activitypoints.description', '', { currencyname });

    const onClose = () => resetPlacedOfferData();

    if (type === 0) showConfirm(title, description, () => openCatalogExternalLink(configString('link.format.duckets')), { onClose });
    else showAlert(title, description, { onClose });
};

/** A new buy widget has no offers until the answer. */
export const requestClubOffers = (send: Send, store: CatalogStoreApi, source: number) => {
    store.getState().setClubOffers(undefined);

    send(new GetClubOffersComposer({ requestSource: source }));
};

/** An offer the credits or activity points cannot pay for gets the "not enough" alert before any dialog. */
const canPayForClubOffer = (offer: ClubBuyOfferData): boolean => {
    const { credits, activityPoints } = userStore.getState();

    if ((offer.priceCredits > 0) && (offer.priceCredits > credits)) {
        showNotEnoughCreditsAlert();

        return false;
    }

    if ((offer.priceActivityPoints > 0) && (offer.priceActivityPoints > (activityPoints[offer.priceActivityPointType] ?? 0))) {
        showNotEnoughActivityPointsAlert(offer.priceActivityPointType);

        return false;
    }

    return true;
};

/**
 * Checks the purse, then opens the club dialog for the page: `hc_membership`'s when the offer came
 * with none (-1).
 */
export const showClubPurchaseConfirmation = (store: CatalogStoreApi, offer: ClubBuyOfferData, pageId: number) => {
    if (!canPayForClubOffer(offer)) return;

    if (pageId === -1) {
        const node = findCatalogNode(store.getState().rootNode, node => (node.pageName === 'hc_membership'));

        if (node) pageId = node.pageId;
    }

    if (pageId >= 0) store.getState().setClubBuyConfirmation({ offer, pageId });
};

export const buyVipOffer = (store: CatalogStoreApi, offer: ClubBuyOfferData, page: IActivePage) => {
    purchaseWillBeGift(store, false);
    showClubPurchaseConfirmation(store, offer, page.pageId);
};

/** As in Flash, gifting sends even a club offer to the purchase confirmation, turned into gifting. */
export const giftVipOffer = (store: CatalogStoreApi, offer: ClubBuyOfferData, page: IActivePage) => {
    purchaseWillBeGift(store, true);
    showPurchaseConfirmation(store, clubBuyOfferAsPurchasableOffer(offer, page), page.pageId);
};

export const confirmClubBuy = (send: Send, store: CatalogStoreApi) => {
    const { clubBuyConfirmation, setClubBuyConfirmation } = store.getState();

    if (!clubBuyConfirmation) return;

    send(new PurchaseFromCatalogComposer({ pageId: clubBuyConfirmation.pageId, offerId: clubBuyConfirmation.offer.offerId, extraParam: '', quantity: 1 }));

    setClubBuyConfirmation(undefined);
};

export const cancelClubBuy = (store: CatalogStoreApi) => {
    const { setVipPurchasePageName, setClubBuyConfirmation } = store.getState();

    setVipPurchasePageName(undefined);
    setClubBuyConfirmation(undefined);
};

/**
 * A VIP member's click on the toolbar's extend promo logs it and asks for the extension offer, which
 * comes back as `HabboClubExtendOffer`.
 */
export const requestClubExtendOfferFromPromo = (send: Send) => {
    if (getPurseClubType(userStore.getState().clubSubscription) !== 2) return;

    send(new EventLogComposer({ event: 'DiscountPromo', data: 'discount', action: 'client.club.extend.discount.clicked', extraString: '', extraInt: 0 }), new GetHabboClubExtendOfferComposer({}));
};

/** The offer's dialog, and the `dialog_show` event log line for the VIP or the basic extension. */
export const showClubExtendOffer = (send: Send, store: CatalogStoreApi, offer: IClubOfferExtendData) => {
    store.getState().setClubExtendOffer(offer);

    send(new EventLogComposer({ event: 'Catalog', data: 'dialog_show', action: offer.vip ? 'vip.membership.extension.purchase' : 'basic.membership.extension.purchase', extraString: '', extraInt: 0 }));
};

/** Checks the purse, buys the extension and closes the dialog. */
export const confirmClubExtend = (send: Send, store: CatalogStoreApi) => {
    const { clubExtendOffer, setClubExtendOffer } = store.getState();

    if (!clubExtendOffer) return;

    if (userStore.getState().credits < clubExtendOffer.priceCredits) {
        showNotEnoughCreditsAlert();

        return;
    }

    if (clubExtendOffer.vip) send(new PurchaseVipMembershipExtensionComposer({ offerId: clubExtendOffer.offerId }));
    else send(new PurchaseBasicMembershipExtensionComposer({ offerId: clubExtendOffer.offerId }));

    setClubExtendOffer(undefined);
};

export const requestClubGiftInfo = (send: Send) => send(new GetClubGiftInfoComposer({}));

/** The gift is picked by its product code, one fewer is available and the dialog closes. */
export const confirmClubGift = (send: Send, store: CatalogStoreApi) => {
    const { clubGiftConfirmation, consumeClubGift, setClubGiftConfirmation } = store.getState();

    if (!clubGiftConfirmation) return;

    send(new SelectClubGiftComposer({ productCode: clubGiftConfirmation.localizationId }));

    consumeClubGift();
    setClubGiftConfirmation(undefined);
};

/**
 * The benefits window while `catalog.vip.benefits.enabled`, otherwise the club web page
 * (`link.format.club`).
 */
export const showVipBenefits = (store: CatalogStoreApi) => {
    if (configBoolean('catalog.vip.benefits.enabled')) store.getState().setVipBenefitsVisible(true);
    else openCatalogExternalLink(configString('link.format.club'));
};

export const openClubCenter = (send: Send) => openClientLink(send, 'habboUI/open/hccenter');

/** Opens the club centre when the user lacks the level. */
export const verifyClubLevel = (send: Send, level: number = 1): boolean => {
    if (Number(userStore.getState().clubLevel) >= level) return true;

    openClubCenter(send);

    return false;
};

/** `hccenter.activity.enabled` unset or empty counts as on. */
export const isClubKickbackEnabled = (config: Record<string, unknown>): boolean => {
    const value = config['hccenter.activity.enabled'];

    if ((value === undefined) || (value === null) || (value === '')) return true;

    return (value === true) || (value === 1) || (value === '1') || (value === 'true');
};

/**
 * Runs on every `habboUI/open/hccenter` link, the window already up included. A new view (`created`)
 * asks for the offers, and the data is asked for again when older than `DATA_UPDATE_INTERVAL_MSEC`
 * with no request out. `now` is `getTimer()`.
 */
export const showClubCenter = (send: Send, store: CatalogStoreApi, now: number, created: boolean) => {
    const { clubCenterUpdating, clubCenterUpdatedAt, setClubCenterUpdating } = store.getState();

    if (created) send(new GetClubOffersComposer({ requestSource: CLUB_OFFERS_SOURCE_CLUB_CENTER }));

    if (clubCenterUpdating || ((now - clubCenterUpdatedAt) <= CLUB_CENTER_DATA_UPDATE_INTERVAL)) return;

    setClubCenterUpdating(true);

    send(new GetBadgesComposer({}), new GetClubGiftInfoComposer({}), new ScrGetKickbackInfoComposer({}));
};

/** A pending update is forgotten with the window. */
export const removeClubCenter = (store: CatalogStoreApi) => {
    systemStore.getState().hideWindow('club_center');

    store.getState().setClubCenterUpdating(false);
};

export const openClubCatalogPage = (pageName: 'hc_membership' | 'club_gifts') => systemStore.getState().showWindow('catalog', { pageName });

export const openClubHelpPage = (send: Send, page: 'hcpayday' | 'habboclub') => openClientLink(send, `habbopages/${page}`);
