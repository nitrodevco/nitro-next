/**
 * The moderation and opening-hours alerts (`HabboAlertDialogManager`).
 *
 * A ban or a closed hotel is told to a player who is then turned away, so `NitroView` registers
 * these before it connects, ahead of every other handler. The `notification.feed.enabled` feed items
 * are not made: no Flash path creates the notification feed.
 *
 * Not ported: the Habbo Way window and its quiz, which closing a moderator caution opens in Flash;
 * the SnowWar game's hotel-closed flag; the login flow's disconnect on maintenance and its
 * disconnected text after a closed-hotel login.
 */
import { BanInfoMessage, BanInfoMessageType, InfoHotelClosedMessage, InfoHotelClosingMessage, LoginFailedHotelClosedMessage, MaintenanceStatusMessage, ModeratorCautionMessage, ModeratorMessage, UserBannedMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { configBoolean, systemStore, translate as t } from '#base/context/system';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * The server's own text when it sends one, else the ban's end and reason. The end is by the player's
 * own clock, and empty for a ban without one (-1).
 */
const getBanInfoText = ({ reason, banExpirySeconds, localizedReason }: BanInfoMessageType) => {
    const expiryDate = (banExpirySeconds > -1) ? new Date(Date.now() + (banExpirySeconds * 1000)).toLocaleString() : '';

    if (localizedReason !== '') return localizedReason.replace('{expiryDate}', expiryDate);

    return `<b>${t('login.banned.until', 'login.banned.until')}</b><br>${expiryDate}<br><b>${t('login.banned.reason', 'login.banned.reason')}</b><br>${reason}`;
};

const getTimeZeroPadded = (value: number) => `0${value}`.slice(-2);

export const registerAlertDialogHandlers = ({ subscribe }: WebSocketConnection) => {
    const { showAlert, showSimpleAlert } = systemStore.getState();

    const notificationItemsEnabled = () => configBoolean('notification.items.enabled');

    const showOpeningHoursAlert = (key: 'opening.hours.closed' | 'opening.hours.disconnected', openHour: number, openMinute: number) => {
        showAlert(t('opening.hours.title', 'opening.hours.title'), t(key, key, { h: getTimeZeroPadded(openHour), m: getTimeZeroPadded(openMinute) }));
    };

    const showModerationMessage = (message: string, url: string) => {
        showSimpleAlert({
            caption: '',
            subtitle: t('mod.alert.title', 'mod.alert.title'),
            message: message.replace(/\\r/g, '\n'),
            linkTitle: t('mod.alert.link', 'mod.alert.link'),
            linkUrl: systemStore.getState().interpolate(url),
            illustration: 'habbo-window-manager-com-illumina_alert_illustrations_frank_neutral',
        });
    };

    return subscribeAll(subscribe, [
        on(ModeratorCautionMessage, (data) => {
            if (!notificationItemsEnabled()) return;

            showModerationMessage(data.message, data.url);
        }),

        on(ModeratorMessage, (data) => {
            if (!notificationItemsEnabled()) return;

            showModerationMessage(data.message, data.url);
        }),

        on(UserBannedMessage, data => showModerationMessage(data.message, '')),

        on(BanInfoMessage, data => showSimpleAlert({ caption: '', message: getBanInfoText(data) })),

        on(InfoHotelClosingMessage, (data) => {
            showSimpleAlert({
                caption: '',
                subtitle: t('opening.hours.title', 'opening.hours.title'),
                message: t('opening.hours.shutdown', 'opening.hours.shutdown', { m: String(data.minutesUntilClosing) }),
            });
        }),

        on(MaintenanceStatusMessage, (data) => {
            showSimpleAlert({
                caption: '',
                subtitle: t('opening.hours.title', 'opening.hours.title'),
                message: t('maintenance.shutdown', 'maintenance.shutdown', { m: String(data.minutesUntilMaintenance), d: String(data.duration) }),
            });
        }),

        on(InfoHotelClosedMessage, data => showOpeningHoursAlert(data.userThrownOutAtClose ? 'opening.hours.disconnected' : 'opening.hours.closed', data.openHour, data.openMinute)),

        on(LoginFailedHotelClosedMessage, data => showOpeningHoursAlert('opening.hours.disconnected', data.openHour, data.openMinute)),
    ]);
};
