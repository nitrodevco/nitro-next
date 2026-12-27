/**
 * The new feature notifications and their links (`NewFeatureNotification`): the keys listed in
 * `notifications.new_feature.active` (comma separated), each shown unless its
 * `notifications.new_feature.condition.<key>` says otherwise. The one condition is
 * `reward_track_incomplete:<track id>`: shown while that track is not complete, tried again every 2
 * seconds, at most 3 more times, while the track is not in yet.
 *
 * Opening one follows `notifications.new_feature.internal_link.<key>` as a client link, else
 * `notifications.new_feature.external_link.<key>` in the browser.
 *
 * Claim notifications: an internal link `claim_product/open/<claimId>` makes the notification one
 * for that claim. When built it asks whether the claim was taken and docks only if not; opened, it
 * asks to claim in a confirmation rather than following the link. A `ClaimProductResult` for it
 * other than 4 takes it down, as does its expiry coming while the client runs.
 */
import { ClaimProductComposer, GetSecondsUntilComposer, HasClaimedProductComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { singularNotificationStore } from '#base/context/singular-notifications';
import { configString, systemDialogFrameId, systemStore } from '#base/context/system';
import { openHabboMainPage } from '#base/utils';

import { hasRewardTrack, isRewardTrackComplete } from '../reward-track/rewardTrackCommands';
import { openClientLink } from '../system/clientLinkCommands';

const RETRY_DELAY_MS = 2000;
const MAX_RETRIES = 3;

const CONDITION_REWARD_TRACK_INCOMPLETE = 'reward_track_incomplete';

const ACTIVE_KEY = 'notifications.new_feature.active';

/** The hotel's value as text, read when it is asked for. */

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

const maybeShowByKey = (key: string, attempt: number) => {
    const state = getConditionState(key);

    if (state === 0) return;

    if (state === -1) {
        if (attempt < MAX_RETRIES) setTimeout(() => maybeShowByKey(key, attempt + 1), RETRY_DELAY_MS);

        return;
    }

    singularNotificationStore.getState().showNewFeatureNotification(key);
};

export const maybeShowNewFeatureNotifications = () => {
    for (const key of configString(ACTIVE_KEY).split(',')) {
        if (key.length) maybeShowByKey(key, 0);
    }
};

/**
 * Not Flash's: Turbo's extension that puts a notice up or takes it down while the client runs
 * (`TurboNoticeMessage`).
 */
export const TURBO_LIVE_NOTICES_CAPABILITY = 'notices.live';

/** The variable names each live notice was last given, by key: one it is no longer given is cleared. */
const liveNoticeVariables = new Map<string, string[]>();

/**
 * Not Flash's (`notices.live`): a notice the server puts up while the client runs, such as a restart
 * countdown. It is taken in as the hotel's own: its variables
 * (`notifications.new_feature.<name>.<key>`), its text (`notifications.new_feature.<key>.desc`) and
 * its key in `notifications.new_feature.active`, then shown like any other, conditions and all.
 * Taken down, it leaves the active list and the toolbar.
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

/** The `ClaimProductResult` that leaves a claim notification up. */
const CLAIM_RESULT_KEEPS_NOTIFICATION = 4;

const CLAIM_LINK = /^claim_product\/open\/([^/]+)$/;

/** The claim id of an internal link `claim_product/open/<claimId>`, else none. */
export const newFeatureClaimIdOf = (internalLink: string): string | undefined => CLAIM_LINK.exec(internalLink)?.[1];

/**
 * A name with no `/` or `$` is one of the window manager's own assets (`reward_track_small_icon`);
 * anything else is a url (`${image.library.url}album1584/...png`, `https://...`).
 */
export const newFeatureImageAsset = (image: string) => ((!image || image.includes('/') || image.includes('$')) ? image : `habbo-window-manager-com-${image}`);

/** Its claim's confirmation is taken down with it, running no callback. */
export const disposeNewFeatureNotification = (key: string) => {
    const { newFeatureClaimNotifications, closeNewFeatureNotification } = singularNotificationStore.getState();
    const dialogId = newFeatureClaimNotifications[key]?.dialogId;

    if (dialogId !== undefined) systemStore.getState().closeDialog(dialogId);

    closeNewFeatureNotification(key);
};

/**
 * The claim's confirmation: `claim_product.<claimId>.title` and `.desc`, the ok button
 * `special_items.claim`, and the picture `claim_product.<claimId>.image`. One already open is
 * brought to the front. Nothing while the server has not said whether the claim was taken, while a
 * claim is on its way, or when one of the three texts is missing. Ok sends the claim; ok or cancel,
 * the confirmation is gone.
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
 * Shows the cancel link and stops the notification's auto-open. A claim notification opens its
 * confirmation; any other follows `notifications.new_feature.internal_link.<key>` as a client link,
 * else `notifications.new_feature.external_link.<key>` in the browser.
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

/** How long until the notification's expiry, or its countdown's end. */
export const requestNewFeatureSecondsUntil = (send: Send, timeStr: string) => send(new GetSecondsUntilComposer({ timeStr }));

/** Whether the auto-open condition's product is claimed. */
export const requestNewFeatureClaimState = (send: Send, claimId: string) => send(new HasClaimedProductComposer({ claimId }));

/**
 * A claim notification that is built but not yet docked asks whether its claim was taken. Asked once
 * per notification.
 */
export const requestNewFeatureClaim = (send: Send, key: string, claimId: string) => {
    const { newFeatureClaimNotifications, setNewFeatureClaimNotification } = singularNotificationStore.getState();

    if (newFeatureClaimNotifications[key]) return;

    setNewFeatureClaimNotification(key, { claimId, asking: true, claiming: false });
    send(new HasClaimedProductComposer({ claimId }));
};

/**
 * Each claim notification still asking about the claim: taken, it goes; not taken, it docks, and
 * opens at once when its `notifications.new_feature.auto_open_condition.<key>` is
 * `not_claimed:<claimId>`.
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

/** Each claim notification for the claim is no longer waiting on it, and goes unless the result is 4. */
export const onNewFeatureClaimProductResult = (claimId: string, result: number) => {
    const { newFeatureClaimNotifications, setNewFeatureClaimNotification } = singularNotificationStore.getState();

    for (const [ key, claim ] of Object.entries(newFeatureClaimNotifications)) {
        if (claim.claimId !== claimId) continue;

        if (result !== CLAIM_RESULT_KEEPS_NOTIFICATION) disposeNewFeatureNotification(key);
        else setNewFeatureClaimNotification(key, { ...claim, claiming: false });
    }
};

/**
 * Not Flash's: the keys a player closed for good (`notifications.new_feature.close.<key>`
 * `forever`), kept in this browser per user. Flash's cancel link only takes a notification down
 * until the client starts again.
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
