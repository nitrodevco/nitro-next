/**
 * What the club gift and safety lock notifications' buttons do (`ClubGiftNotification`,
 * `SafetyLockedNotification`).
 */
import { singularNotificationStore } from '#base/context/singular-notifications';
import { configString } from '#base/context/system';
import { openHabboMainPage } from '#base/utils';

import { openClubCatalogPage } from '../catalog/catalogClubCommands';

/** Disposed without `isCancelled`, so the next `ClubGiftNotificationEvent` docks it again. */
export const openClubGiftList = () => {
    openClubCatalogPage('club_gifts');
    singularNotificationStore.getState().closeClubGiftNotification(false);
};

/**
 * Opens the account's security page (`link.format.safetylock_unlock`) in the hotel's main browser
 * window. The notification stays up.
 */
export const openSafetyLockUnlockPage = () => {
    const url = configString('link.format.safetylock_unlock');

    openHabboMainPage(url);
};
