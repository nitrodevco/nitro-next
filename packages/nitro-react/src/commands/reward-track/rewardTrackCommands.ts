/**
 * The reward tracks (`RewardTrackController`, `reward_track/open/<id>`, Progression > Introduction),
 * which the server sends unasked.
 *
 * - `RewardTracks` replaces the tracks, with none when disabled. A reload, a disable or a
 *   replacement of tracks already held closes the views and the premium confirmation; a reload while
 *   a track was on show says so in an alert.
 * - `RewardTrackProgress` sets a task's progress and the track's points. Points gained show a bubble
 *   with the task's icon that opens the track (`reward_track.task.notification.completed`).
 * - `RewardTrackClaimResult` marks the prize claimed and says so, or says why it failed
 *   (`reward_track.claim.notification.fail.<code>`).
 * - `RewardTrackPremiumPurchaseResult` marks the track premium with its new points and closes the
 *   confirmation, or says why it failed and lets the confirmation be pressed again.
 * - The progression menu's count is the claimable prizes of every track, and each track's menu item
 *   counts its own.
 */
import type { RewardTrackClaimResultMessageType, RewardTrackPremiumPurchaseResultMessageType, RewardTrackProgressMessageType, RewardTracksMessageType } from '@nitrodevco/nitro-packets';
import { ClaimRewardTrackPrizeComposer, PurchaseRewardTrackPremiumComposer } from '@nitrodevco/nitro-packets';
import { GetAssetManager } from '@nitrodevco/nitro-renderer';

import { Send } from '#base/context/communication';
import { notificationStore } from '#base/context/notifications';
import { rewardTrackStore, RewardTrackTask } from '#base/context/reward-track';
import { systemStore, translate as t } from '#base/context/system';

/** The window manager's bitmaps, as the layouts' `asset_uri`s name them. */
export const rewardTrackAsset = (name: string) => `habbo-window-manager-com-${name}`;

const hasRewardTrackAsset = (name: string) => !!GetAssetManager().getTexture(rewardTrackAsset(name));

/** The track's own icon for the task (`reward_track_tasks_<track>_<task>`), else its action type's. */
export const getRewardTrackTaskIconAssetName = (trackId: string, task: RewardTrackTask) => {
    const own = `reward_track_tasks_${trackId}_${task.id}`;

    return hasRewardTrackAsset(own) ? own : `reward_track_tasks_${task.actionType.toLowerCase()}`;
};

/** An info bubble, with the window manager's bitmap `icon` when it has one, opening `link`. */
const showNotification = (text: string, icon?: string, link?: string) => notificationStore.getState().addNotification(text, 'info', (icon && hasRewardTrackAsset(icon)) ? rewardTrackAsset(icon) : undefined, link);

const notify = (key: string, icon?: string) => showNotification(t(key, key), icon);

const notifyResult = (prefix: string, code: number) => notify(`${prefix}${code}`);

export const getRewardTrack = (trackId: string) => rewardTrackStore.getState().tracks.find(track => track.id === trackId);

export const onRewardTracks = (data: RewardTracksMessageType) => {
    const { tracks, shownTrackId, setTracks } = rewardTrackStore.getState();
    const wasShowing = shownTrackId !== undefined;
    const disposesViews = data.reload || data.disabled || (tracks.length > 0);

    setTracks(data.disabled ? [] : data.tracks, !disposesViews);

    if (data.reload && wasShowing) systemStore.getState().showAlert(t('reward_track.reload.title', 'reward_track.reload.title'), t('reward_track.reload.desc', 'reward_track.reload.desc'));
};

/** Also shows a bubble for the points gained. */
export const onRewardTrackProgress = (data: RewardTrackProgressMessageType) => {
    const track = getRewardTrack(data.trackId);

    if (!track) return;

    const gained = data.points - track.points;
    const task = track.tasks.find(task => task.id === data.taskId);

    rewardTrackStore.getState().updateTrack(data.trackId, track => ({
        ...track,
        points: data.points,
        tasks: track.tasks.map(task => ((task.id === data.taskId) ? { ...task, progressCount: data.progressCount } : task)),
    }));

    if (task && (gained > 0)) showNotification(t('reward_track.task.notification.completed', '', { points: String(gained) }), getRewardTrackTaskIconAssetName(track.id, task), `reward_track/open/${track.id}`);
};

export const onRewardTrackClaimResult = (data: RewardTrackClaimResultMessageType) => {
    if (data.resultCode !== 0) {
        notifyResult('reward_track.claim.notification.fail.', data.resultCode);

        return;
    }

    const track = getRewardTrack(data.trackId);

    if (!track) return;

    const prize = track.prizes.find(prize => prize.id === data.rewardId);

    rewardTrackStore.getState().updateTrack(data.trackId, track => ({ ...track, prizes: track.prizes.map(prize => ((prize.id === data.rewardId) ? { ...prize, claimed: true } : prize)) }));

    notify('reward_track.claim.notification.success', prize?.premium ? 'reward_track_premium_track' : 'reward_track_free_track');
};

export const onRewardTrackPremiumPurchaseResult = (data: RewardTrackPremiumPurchaseResultMessageType) => {
    const { premiumConfirmationTrackId, setPremiumConfirmationTrackId, notePremiumPurchaseFailed, updateTrack } = rewardTrackStore.getState();

    if (data.resultCode !== 0) {
        notifyResult('reward_track.premium.notification.fail.', data.resultCode);

        if (premiumConfirmationTrackId !== undefined) notePremiumPurchaseFailed();

        return;
    }

    if (!getRewardTrack(data.trackId)) {
        setPremiumConfirmationTrackId(undefined);

        return;
    }

    updateTrack(data.trackId, track => ({ ...track, premium: true, points: data.points }));
    setPremiumConfirmationTrackId(undefined);
    notify('reward_track.premium.notification.success');
};

/** Shows a track that is held, making its view the first time; any other does nothing. */
export const openRewardTrack = (trackId: string) => {
    if (!getRewardTrack(trackId)) return;

    rewardTrackStore.getState().showTrack(trackId);
};

/** `reward_track/open/<id>`. */
export const openRewardTrackLink = (parts: string[]) => {
    if ((parts.length >= 3) && (parts[1] === 'open')) openRewardTrack(parts[2]);
};

export const hideRewardTrack = () => rewardTrackStore.getState().hideTrack();

export const claimRewardTrackPrize = (send: Send, trackId: string, prizeId: string) => send(new ClaimRewardTrackPrizeComposer({ trackId, prizeId }));

export const purchaseRewardTrackPremium = (send: Send, trackId: string) => send(new PurchaseRewardTrackPremiumComposer({ trackId }));

/** Any confirmation already open is closed first. */
export const openRewardTrackPremiumConfirmation = (trackId: string) => rewardTrackStore.getState().setPremiumConfirmationTrackId(trackId);
export const closeRewardTrackPremiumConfirmation = () => rewardTrackStore.getState().setPremiumConfirmationTrackId(undefined);

/** For the new feature notification's `reward_track_incomplete` condition. */
export const hasRewardTrack = (trackId: string) => !!getRewardTrack(trackId);
export const isRewardTrackComplete = (trackId: string) => !!getRewardTrack(trackId)?.complete;
