/**
 * Shows the notification a server-named type describes (`NotificationDialogMessageEvent`) or a
 * client feature raises by type (`builders_club.membership_in_grace`).
 *
 * The hotel's external variable `notification.<type>`, when set, is a JSON object merged over the
 * parameters, and its keys win. Its `display` decides the rest: `BUBBLE` is an `info` bubble in the
 * side stack, and anything else (`POP_UP`, or no `display`) opens a `NotificationPopup`.
 *
 * `delivery` (`PERSISTENT`) tells the server to keep the notification for a user who is offline;
 * nothing in the client reads it.
 */
import { RoomEnterEffect } from '@nitrodevco/nitro-renderer';

import { NOTIFICATION_ASSETS, notificationStore } from '#base/context/notifications';
import { configBoolean, systemStore } from '#base/context/system';
import { configReader } from '#base/utils';

export type NotificationParameters = Record<string, string>;

/** Marks an image that is a url rather than a library bitmap. */
const IMAGE_LIBRARY_PLACEHOLDER = '${image.library.url}';

/** A popup link that stays inside the client. */
const EVENT_LINK_PREFIX = 'event:';

/**
 * The parameter of that name when the map has it (an empty one included), else the text
 * `notification.<type>.<part>` with every parameter filled in as `%name%`, when the hotel has that
 * text or `required` asks for it anyway, in which case a missing text reads as its own key.
 * Otherwise `undefined`.
 */
export const getNotificationPart = (parameters: NotificationParameters, type: string, part: string, required: boolean): string | undefined => {
    if (Object.hasOwn(parameters, part)) return parameters[part];

    const key = [ 'notification', type, part ].join('.');
    const { localizations, getLocalizationValue } = systemStore.getState();

    if ((localizations[key] !== undefined) || required) return getLocalizationValue(key, key, parameters);

    return undefined;
};

/**
 * The `image` parameter, else the type's own picture in the image library,
 * `${image.library.url}notifications/<type with every . made _>.png`.
 */
export const getNotificationImageUrl = (parameters: NotificationParameters, type: string): string => parameters['image'] ?? `${IMAGE_LIBRARY_PLACEHOLDER}notifications/${type.replace(/\./g, '_')}.png`;

/**
 * A bitmap of the notifications library by name (`chests_icon_chest_empty`) stays a name. Anything
 * else is a url, with its `${...}` resolved from the config.
 */
const resolveNotificationImage = (image: string): string => {
    if (!image.includes(IMAGE_LIBRARY_PLACEHOLDER) && Object.hasOwn(NOTIFICATION_ASSETS, image)) return image;

    return configReader(systemStore.getState().config).resolve(image);
};

/** A popup draws an `event:` link as the `action` button. */
export const isNotificationEventLink = (linkUrl: string | undefined): linkUrl is string => (linkUrl !== undefined) && (linkUrl.substring(0, EVENT_LINK_PREFIX.length) === EVENT_LINK_PREFIX);

/** The client link an `event:` url names. */
export const notificationEventLink = (linkUrl: string) => linkUrl.substring(EVENT_LINK_PREFIX.length);

export const showNotification = (type: string, parameters: NotificationParameters = {}) => {
    const { config } = systemStore.getState();
    const { configString } = configReader(config);
    const merged: NotificationParameters = { ...parameters };
    const propertyKey = `notification.${type}`;

    // The object's keys override the parameters.
    if (Object.hasOwn(config, propertyKey)) {
        let decoded: unknown = undefined;

        try {
            decoded = JSON.parse(configString(`notification.${type}`));
        } catch {
            // Flash throws on a value that is not JSON and loses the notification; here the
            // parameters are shown as they came.
        }

        if (decoded && (typeof decoded === 'object')) {
            for (const [ key, value ] of Object.entries(decoded)) merged[key] = String(value);
        }
    }

    if (merged['display'] === 'BUBBLE') {
        const message = getNotificationPart(merged, type, 'message', true) ?? '';
        const linkUrl = getNotificationPart(merged, type, 'linkUrl', false);

        notificationStore.getState().addNotification(
            message,
            'info',
            resolveNotificationImage(getNotificationImageUrl(merged, type)),
            // An `event:` link goes without its prefix, any other as it is.
            isNotificationEventLink(linkUrl) ? notificationEventLink(linkUrl) : linkUrl,
        );

        return;
    }

    const linkUrl = getNotificationPart(merged, type, 'linkUrl', false);

    notificationStore.getState().addNotificationPopup({
        title: getNotificationPart(merged, type, 'title', true) ?? '',
        message: (getNotificationPart(merged, type, 'message', true) ?? '').replace(/\\r/g, '\n'),
        linkUrl,
        linkTitle: (linkUrl !== undefined) ? (getNotificationPart(merged, type, 'linkTitle', false) ?? linkUrl) : undefined,
        image: resolveNotificationImage(getNotificationImageUrl(merged, type)),
        critical: (merged['alertStyle'] === 'critical'),
    });
};

/** How long after the room entry effect the disclaimer waits. */
const MODERATION_DISCLAIMER_DELAY_MS = 5000;

/**
 * On every room entry, shows `mod.chatdisclaimer` (`NA` when the hotel has no such text) as an
 * `info` bubble, once. While the room entry effect runs it waits for the effect's whole running time
 * and 5 s more, with one wait at a time, and asks again then.
 */
export const showModerationDisclaimer = () => {
    // A hotel may supply its own room-entry notice; absent this setting, keep the AS3 behavior.
    if (!configBoolean('notifications.moderation.disclaimer.enabled', true)) return;

    const { moderationDisclaimerShown, moderationDisclaimerPending, patchModerationDisclaimer, addNotification } = notificationStore.getState();

    if (RoomEnterEffect.isRunning()) {
        if (moderationDisclaimerPending) return;

        patchModerationDisclaimer({ moderationDisclaimerPending: true });
        setTimeout(() => {
            notificationStore.getState().patchModerationDisclaimer({ moderationDisclaimerPending: false });
            showModerationDisclaimer();
        }, RoomEnterEffect.totalRunningTime + MODERATION_DISCLAIMER_DELAY_MS);

        return;
    }

    if (moderationDisclaimerShown) return;

    addNotification(systemStore.getState().getLocalizationValue('mod.chatdisclaimer', 'NA'), 'info');
    patchModerationDisclaimer({ moderationDisclaimerShown: true });
};
