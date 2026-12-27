/**
 * Flash's `ExternalInterface.call(path, ...args)`, as in Habbo's JavaScript client: calls a function
 * of the page around the client on its owner, and only one of `PAGE_FUNCTIONS`.
 *
 * Not ported: the names added by `addCallback`, which the client never calls back.
 */

/** The page functions the client may call: the allowlist of Habbo's JavaScript client, in its order. */
export const PAGE_FUNCTIONS: ReadonlySet<string> = new Set([
    'FlashExternalInterface.legacyTrack',
    'FlashExternalInterface.track',
    'FlashExternalInterface.logError',
    'FlashExternalInterface.logLoginStep',
    'FlashExternalInterface.logDisconnection',
    'FlashExternalInterface.reconnectAfterDisconnect',
    'FlashExternalInterface.loadConversionTrackingFrame',
    'FlashExternalInterface.showInterstitial',
    'FlashExternalInterface.updateBuildersClub',
    'FlashExternalInterface.updateName',
    'NewUserReception.newUserCheckHcMembership',
    'TargetedWebOffer.checkOffer',
    'SponsorPay.loadIntegration',
    'SponsorPay.showVideo',
    'SponsorPay.backgroundLoad',
    'supersaverAdsLoadCampaigns',
    'supersaverAdsCamapaignEngage',
    'supersonicAdsLoadCampaigns',
    'supersonicAdsCamapaignEngage',
]);

/**
 * Calls the page's function at a dotted path of `PAGE_FUNCTIONS` (`SponsorPay.showVideo`). A path
 * off the list, or one naming no function (a page without the script), throws; callers catch and log
 * both where Flash catches.
 */
export const callPageFunction = (path: string, ...args: unknown[]): unknown => {
    if (!PAGE_FUNCTIONS.has(path)) throw new Error(`${path} is not a page function the client calls`);

    let owner: unknown = globalThis;
    let value: unknown = globalThis;

    for (const part of path.split('.')) {
        owner = value;
        value = ((value !== null) && (value !== undefined)) ? Reflect.get(Object(value), part) : undefined;
    }

    if (typeof value !== 'function') throw new Error(`${path} is not a function`);

    return Reflect.apply(value, owner, args);
};

/**
 * As most of Flash's calls are made: a missing or throwing page function answers undefined, since
 * Flash does not marshal the page's exceptions back.
 */
export const tryCallPageFunction = (path: string, ...args: unknown[]): unknown => {
    try {
        return callPageFunction(path, ...args);
    } catch {
        return undefined;
    }
};
