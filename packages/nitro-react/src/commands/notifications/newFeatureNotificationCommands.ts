/**
 * `SingularNotificationController.maybeShowNewFeatureNotification` and `NewFeatureNotification`'s
 * link: the promotions named in `notifications.new_feature.active` (a comma list of keys), each
 * shown unless its `notifications.new_feature.condition.<key>` says otherwise. The one condition
 * Flash knows is `reward_track_incomplete:<track id>`: shown while that track is not complete,
 * tried again every 2 seconds - at most 3 more times - while the track is not in yet.
 *
 * `openConfiguredLink`: `notifications.new_feature.internal_link.<key>` as a client link, else
 * `notifications.new_feature.external_link.<key>` in the browser.
 *
 * Build 145's claim notifications: an internal link `claim_product/open/<claimId>` makes the
 * notification one for that claim (`NewFeatureNotification.claimId`). Built, it asks whether the
 * claim was taken and docks only if not (`unk_5fb361`); opened, it asks to claim in a confirmation
 * rather than following the link (`unk_3b45f2`); a `ClaimProductResult` for it other than 4 takes it
 * down, as does its expiry coming while the client runs (`unk_e86b19`).
 */
import { ClaimProductComposer, GetSecondsUntilComposer, HasClaimedProductComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { singularNotificationStore } from '#base/context/singular-notifications';
import { configString, systemDialogFrameId, systemStore } from '#base/context/system';
import { openHabboMainPage } from '#base/utils';

import { hasRewardTrack, isRewardTrackComplete } from '../reward-track/rewardTrackCommands';
import { openClientLink } from '../system/clientLinkCommands';

/** `setTimeout(maybeShowNewFeatureNotificationByKey, 2000, key, attempt + 1)` while `attempt < 3`. */
const RETRY_DELAY_MS = 2000;
const MAX_RETRIES = 3;

const CONDITION_REWARD_TRACK_INCOMPLETE = 'reward_track_incomplete';

const ACTIVE_KEY = 'notifications.new_feature.active';

/** `getProperty`: the hotel's value as text, read when it is asked for. */

/** `getNewFeatureConditionState`: 1 show, 0 don't, -1 not known yet. */
const getConditionState = (key: string): number => {
    const condition = configString(`notifications.new_feature.condition.${key}`);

    if (!condition.length) return 1;

    const parts = condition.split(':');

    if (parts.length < 2) return 1;

    if (parts[0] === CONDITION_REWARD_TRACK_INCOMPLETE) {
        if (!hasRewardTrack(parts[1])) return -1;

        return isRewardTrackComplete(parts[1]) ? 0 : 1;
    }

    return 1;
};

/** `maybeShowNewFeatureNotificationByKey`. */
const maybeShowByKey = (key: string, attempt: number) => {
    const state = getConditionState(key);

    if (state === 0) return;

    if (state === -1) {
        if (attempt < MAX_RETRIES) setTimeout(() => maybeShowByKey(key, attempt + 1), RETRY_DELAY_MS);

        return;
    }

    singularNotificationStore.getState().showNewFeatureNotification(key);
};

/** `maybeShowNewFeatureNotification`. */
export const maybeShowNewFeatureNotifications = () => {
    for (const key of configString(ACTIVE_KEY).split(',')) {
        if (key.length) maybeShowByKey(key, 0);
    }
};

/** Not Flash's: Turbo's extension that puts a notice up or takes it down while the client runs (`TurboNoticeMessage`). */
export const TURBO_LIVE_NOTICES_CAPABILITY = 'notices.live';

/** The variable names each live notice was last given, by key: one it is no longer given is cleared. */
const liveNoticeVariables = new Map<string, string[]>();

/**
 * Not Flash's (`notices.live`): a notice the server puts up while the client runs - the countdown
 * of a restart, say - taken in as the hotel's own: its variables
 * (`notifications.new_feature.<name>.<key>`), its text (`notifications.new_feature.<key>.desc`) and
 * its key in `notifications.new_feature.active`, then shown as `maybeShowNewFeatureNotificationByKey`
 * shows one, conditions and all. Taken down, it leaves the active list and the toolbar.
 */
export const applyLiveNewFeatureNotification = (key: string, shown: boolean, variables: Record<string, string>, desc: string) => {
    if (!key.length || key.includes(',')) return;

    const { setConfigValue, setLocalization } = systemStore.getState();
    const active = configString(ACTIVE_KEY).split(',').filter(entry => entry.length && (entry !== key));

    if (!shown) {
        setConfigValue(ACTIVE_KEY, active.join(','));
        disposeNewFeatureNotification(key);

        return;
    }

    for (const name of liveNoticeVariables.get(key) ?? []) {
        if (!(name in variables)) setConfigValue(`notifications.new_feature.${name}.${key}`, '');
    }

    for (const [ name, value ] of Object.entries(variables)) setConfigValue(`notifications.new_feature.${name}.${key}`, value);

    liveNoticeVariables.set(key, Object.keys(variables));
    setLocalization({ [`notifications.new_feature.${key}.desc`]: desc });
    setConfigValue(ACTIVE_KEY, [ ...active, key ].join(','));
    maybeShowByKey(key, 0);
};

/** `NewFeatureNotification.unk_1ad7ec`: the `ClaimProductResult` that leaves a claim notification up. */
const CLAIM_RESULT_KEEPS_NOTIFICATION = 4;

const CLAIM_LINK = /^claim_product\/open\/([^/]+)$/;

/** Build 145's constructor: the claim of an internal link `claim_product/open/<claimId>`, else none (`claimId`). */
export const newFeatureClaimIdOf = (internalLink: string): string | undefined => CLAIM_LINK.exec(internalLink)?.[1];

/**
 * `static_bitmap.assetUri`: the window context's `ResourceManager.retrieveAsset` takes the window
 * manager's own asset of that name (`reward_track_small_icon`), else loads the name as a url
 * (`${image.library.url}album1584/...png`, `https://...`).
 */
export const newFeatureImageAsset = (image: string) => ((!image || image.includes('/') || image.includes('$')) ? image : `habbo-window-manager-com-${image}`);

/** `NewFeatureNotification.dispose`: its claim's confirmation taken down with it (`unk_083ea3.dispose()`), running no callback. */
export const disposeNewFeatureNotification = (key: string) => {
    const { newFeatureClaimNotifications, closeNewFeatureNotification } = singularNotificationStore.getState();
    const dialogId = newFeatureClaimNotifications[key]?.dialogId;

    if (dialogId !== undefined) systemStore.getState().closeDialog(dialogId);

    closeNewFeatureNotification(key);
};

/**
 * Build 145's `unk_3b45f2(claimId)`: the claim's confirmation - `claim_product.<claimId>.title` and
 * `.desc`, its ok button `special_items.claim`, the picture `claim_product.<claimId>.image` beside
 * the text - or, one being open, that one brought to the front. Nothing while the server has not
 * said whether the claim was taken, while a claim is on its way, or when one of the three texts is
 * missing. Ok sends the claim; ok or cancel, the confirmation is gone.
 */
const showNewFeatureClaimConfirm = (send: Send, key: string) => {
    const claim = singularNotificationStore.getState().newFeatureClaimNotifications[key];

    if (!claim || claim.asking || claim.claiming) return;

    const { dialogs, bringWindowToFront, getLocalizationValue, showConfirm } = systemStore.getState();

    if ((claim.dialogId !== undefined) && dialogs.some(dialog => dialog.id === claim.dialogId)) {
        bringWindowToFront(systemDialogFrameId(claim.dialogId));

        return;
    }

    const texts = `claim_product.${claim.claimId}`;
    const title = getLocalizationValue(`${texts}.title`, '');
    const description = getLocalizationValue(`${texts}.desc`, '');
    const okCaption = getLocalizationValue('special_items.claim', '');

    if (!title || !description || !okCaption) return;

    const image = configString(`${texts}.image`).trim();
    // The callback hears only the confirmation open for the notification now.
    const answer = (event: 'WE_OK' | 'WE_CANCEL') => {
        const { newFeatureClaimNotifications, setNewFeatureClaimNotification } = singularNotificationStore.getState();
        const current = newFeatureClaimNotifications[key];

        if (!current || (current.dialogId !== dialogId)) return;

        const confirmed = event === 'WE_OK';

        if (confirmed) send(new ClaimProductComposer({ claimId: current.claimId }));

        setNewFeatureClaimNotification(key, { ...current, dialogId: undefined, claiming: confirmed });
    };
    const dialogId = showConfirm(title, description, () => undefined, { okCaption, onClose: answer, ...(image ? { illustration: newFeatureImageAsset(image) } : {}) });

    singularNotificationStore.getState().setNewFeatureClaimNotification(key, { ...claim, dialogId });
};

/**
 * `openConfiguredLink`: the cancel link shown; a claim notification's confirmation (build 145),
 * else `notifications.new_feature.internal_link.<key>` as a client link, else
 * `notifications.new_feature.external_link.<key>` in the browser. The auto-open it stops is the
 * notification's own.
 */
export const openNewFeatureLink = (send: Send, key: string) => {
    singularNotificationStore.getState().markNewFeatureNotificationOpened(key);

    const internalLink = configString(`notifications.new_feature.internal_link.${key}`);

    if (newFeatureClaimIdOf(internalLink) !== undefined) {
        showNewFeatureClaimConfirm(send, key);

        return;
    }

    if (internalLink !== '') {
        openClientLink(send, internalLink);

        return;
    }

    const externalLink = configString(`notifications.new_feature.external_link.${key}`);

    openHabboMainPage(externalLink);
};

/** `NewFeatureNotification`'s constructor: how long until its expiry, or its countdown's end (`GetSecondsUntilMessageComposer`). */
export const requestNewFeatureSecondsUntil = (send: Send, timeStr: string) => send(new GetSecondsUntilComposer({ timeStr }));

/** `NewFeatureNotification.initializeAutoOpen`: whether the auto-open condition's product is claimed. */
export const requestNewFeatureClaimState = (send: Send, claimId: string) => send(new HasClaimedProductComposer({ claimId }));

/**
 * Build 145's `init` -> `unk_5fb361(claimId)`: a claim notification, built but not yet docked, listens
 * for its claim's answers and asks whether it was taken. Asked once per notification.
 */
export const requestNewFeatureClaim = (send: Send, key: string, claimId: string) => {
    const { newFeatureClaimNotifications, setNewFeatureClaimNotification } = singularNotificationStore.getState();

    if (newFeatureClaimNotifications[key]) return;

    setNewFeatureClaimNotification(key, { claimId, asking: true, claiming: false });
    send(new HasClaimedProductComposer({ claimId }));
};

/**
 * Build 145's `unk_5fb361` hearing `HasClaimedProductResponse`: each claim notification still asking
 * about the claim stops listening for the answer. Taken, it goes; not taken, it docks
 * (`unk_bd55bf`) - and opens at once (`openConfiguredLink`) when its
 * `notifications.new_feature.auto_open_condition.<key>` is `not_claimed:<claimId>`.
 */
export const onNewFeatureHasClaimedProduct = (send: Send, claimId: string, hasClaimed: boolean) => {
    const { newFeatureClaimNotifications, setNewFeatureClaimNotification, attachNewFeatureNotification } = singularNotificationStore.getState();

    for (const [ key, claim ] of Object.entries(newFeatureClaimNotifications)) {
        if (!claim.asking || (claim.claimId !== claimId)) continue;

        if (hasClaimed) {
            disposeNewFeatureNotification(key);

            continue;
        }

        setNewFeatureClaimNotification(key, { ...claim, asking: false });
        attachNewFeatureNotification(key);

        if (configString(`notifications.new_feature.auto_open_condition.${key}`) === `not_claimed:${claimId}`) openNewFeatureLink(send, key);
    }
};

/**
 * Build 145's `unk_5fb361` hearing `ClaimProductResult`: each claim notification for the claim is
 * no longer waiting on it (`unk_931c1f`), and goes unless the result is 4.
 */
export const onNewFeatureClaimProductResult = (claimId: string, result: number) => {
    const { newFeatureClaimNotifications, setNewFeatureClaimNotification } = singularNotificationStore.getState();

    for (const [ key, claim ] of Object.entries(newFeatureClaimNotifications)) {
        if (claim.claimId !== claimId) continue;

        if (result !== CLAIM_RESULT_KEEPS_NOTIFICATION) disposeNewFeatureNotification(key);
        else setNewFeatureClaimNotification(key, { ...claim, claiming: false });
    }
};

/**
 * Not Flash's: the keys a player closed for good (`notifications.new_feature.close.<key>` `forever`),
 * kept in this browser per user. Flash's cancel link only takes a notification down until the
 * client starts again.
 */
const closedForeverStorageKey = (userId: number) => `nitro.new_feature.closed.${userId}`;

const readClosedForever = (userId: number): string[] => {
    try {
        const value = JSON.parse(window.localStorage.getItem(closedForeverStorageKey(userId)) ?? '[]') as unknown;

        return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
    } catch {
        return [];
    }
};

export const isNewFeatureClosedForever = (userId: number, key: string) => readClosedForever(userId).includes(key);

export const rememberNewFeatureClosedForever = (userId: number, key: string) => {
    const closed = readClosedForever(userId);

    if (closed.includes(key)) return;

    try {
        window.localStorage.setItem(closedForeverStorageKey(userId), JSON.stringify([ ...closed, key ]));
    } catch {
        // A browser that keeps nothing closes it until the next start, as Flash does.
    }
};
