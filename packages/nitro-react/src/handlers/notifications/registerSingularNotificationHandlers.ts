/**
 * The notification windows the server raises: MOTD, club gift, safety lock and
 * `NewFeatureNotification`.
 * - Safety lock status 1 is unlocked. The session's own `accountSafetyLocked` flag is set in
 *   `registerUserInfoHandlers`.
 * - `TurboNoticeMessage` is not Flash's: Turbo's `notices.live` puts a `NewFeatureNotification` up
 *   (or takes it down) while the client runs, as a restart's countdown notice.
 * - The `notification.feed.enabled` feed items are not made: no Flash path creates the notification
 *   feed.
 */
import { AccountSafetyLockStatusChangeMessage, ClaimProductResultMessage, ClubGiftNotificationEventMessage, EpicPopupMessage, HasClaimedProductResponseMessage, MOTDNotificationEventMessage, TurboNoticeMessage, UserObjectMessage } from '@nitrodevco/nitro-packets';

import { applyLiveNewFeatureNotification, onNewFeatureClaimProductResult, onNewFeatureHasClaimedProduct } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { singularNotificationStore } from '#base/context/singular-notifications';
import { configBoolean } from '#base/context/system';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerSingularNotificationHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { showMotdNotification, showClubGiftNotification, showSafetyLockedNotification, hideSafetyLockedNotification, showEpicPopup } = singularNotificationStore.getState();

    return subscribeAll(subscribe, [
        // The answers the new feature auto-open waits on: taken stops it, not taken arms it, and a
        // claim of 0 or 1 stops it. Claim notifications hear them too.
        on(HasClaimedProductResponseMessage, (data) => {
            singularNotificationStore.getState().setNewFeatureClaim(data.claimId, data.hasClaimed);
            onNewFeatureHasClaimedProduct(send, data.claimId, data.hasClaimed);
        }),
        on(ClaimProductResultMessage, (data) => {
            if ((data.result === 0) || (data.result === 1)) singularNotificationStore.getState().setNewFeatureClaim(data.claimId, true);

            onNewFeatureClaimProductResult(data.claimId, data.result);
        }),
        on(MOTDNotificationEventMessage, (data) => {
            if (!data.messages.length) return;

            if (configBoolean('notification.items.enabled')) showMotdNotification(data.messages);
        }),

        on(EpicPopupMessage, (data) => {
            showEpicPopup(data.imageUri);
        }),

        on(ClubGiftNotificationEventMessage, (data) => {
            if (data.numGifts < 1) return;

            showClubGiftNotification();
        }),

        on(UserObjectMessage, (data) => {
            if (data.userInfo.accountSafetyLocked) showSafetyLockedNotification();
        }),

        on(TurboNoticeMessage, data => applyLiveNewFeatureNotification(data.key, data.shown, data.variables, data.desc)),

        on(AccountSafetyLockStatusChangeMessage, (data) => {
            if (data.status === 1) hideSafetyLockedNotification();
        }),
    ]);
};
