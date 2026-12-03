/**
 * Flash's `ExternalInterface.call(path, ...args)` as build 128 has it (`_unmatched/UnknownClass_7aab59.js`):
 * a function of the page around the client, called on its owner - and only one of `PAGE_FUNCTIONS`,
 * the names build 128's `installBrowserExternalInterfaces_2` allows (`vsr`). Build 116 evaluated any
 * other path as a script (`globalThis.eval`); the port never did, and now calls nothing else either.
 *
 * Build 128 also allows the names a page callback was added under (`addCallback`); the port's
 * callbacks are set on the page directly and the client never calls one back.
 */

/** The page functions the client may call: build 128's allowlist, in its order. */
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
 * The page's function at a dotted path of `PAGE_FUNCTIONS` (`SponsorPay.showVideo`), called on its
 * owner. A path off the list throws without calling anything, and so does one that names no
 * function, as the call does on a page without the script - the callers catch and log both where
 * Flash catches.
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
 * `callPageFunction` as most of Flash's calls are made: a page without the function, or one that
 * throws, answers undefined - Flash does not marshal the page's exceptions back.
 */
export const tryCallPageFunction = (path: string, ...args: unknown[]): unknown => {
    try {
        return callPageFunction(path, ...args);
    } catch {
        return undefined;
    }
};
