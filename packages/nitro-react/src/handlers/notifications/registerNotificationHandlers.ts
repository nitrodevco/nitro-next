/**
 * The bubbles and alerts the server raises on its own (`notifications/IncomingMessages`). Only
 * listeners whose packet the port parses and whose destination exists are here.
 *
 * Flash draws a bitmap it has to hand; here a bubble takes an image URL, so a badge is built from
 * its asset URL and a pet is drawn by the bubble from the figure its packet carries
 * (`NotificationOptions.pet`). The `notification.feed.enabled` feed items are not made: no Flash
 * path creates the feed.
 */
import { BadgeReceivedEventMessage, ClaimProductResultMessage, ClubGiftSelectedEventMessage, HabboBroadcastMessage, InfoFeedEnableMessage, IPetFigureData, NotificationDialogMessage, OpenConnectionMessage, PetLevelNotificationEventMessage, PetReceivedMessage, PetRespectFailedMessage, RoomEntryInfoMessage, RoomMessageNotificationMessage } from '@nitrodevco/nitro-packets';
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import { showModerationDisclaimer, showNotification } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { notificationStore } from '#base/context/notifications';
import { badgeImageUrl, systemStore, translate as t } from '#base/context/system';
import { LayoutImage } from '#base/theme';
import { getBadgeName } from '#base/utils';

import { on, subscribeAll } from '../packetSubscriptions';

const FRANK_NEUTRAL = 'habbo-window-manager-com-illumina_alert_illustrations_frank_neutral';

const badgeName = (code: string) => getBadgeName(systemStore.getState().getLocalizationValue, code);

const badgeImage = (code: string) => badgeImageUrl(code) || undefined;

const petImage = ({ typeId, paletteId, color }: IPetFigureData) => ({ typeId, paletteId, color: parseInt(color, 16) || 0 });

/**
 * A floor item's icon, a wall item's, or an effect's `fx_icon_<id>`. Wallpaper (3001), floor (3002)
 * and landscape (4057) have their own pictures, published as `inventory_furni_icon_*`. Nothing for
 * any other type.
 */
const productImage = (productType: string, classId: number, extraParam: string): string | undefined => {
    switch (productType) {
        case 's': return GetRoomEngine().getFurnitureFloorIconUrl(classId);
        case 'i':
            switch (classId) {
                case 3001: return LayoutImage('habbo-window-manager-com/inventory_furni_icon_wallpaper.png');
                case 3002: return LayoutImage('habbo-window-manager-com/inventory_furni_icon_floor.png');
                case 4057: return LayoutImage('habbo-window-manager-com/inventory_furni_icon_landscape.png');
                default: return GetRoomEngine().getFurnitureWallIconUrl(classId, extraParam);
            }
        case 'e': return LayoutImage(`habbo-inventory-com/fx_icon_${classId}.png`);
        default: return undefined;
    }
};

export const registerNotificationHandlers = ({ subscribe }: WebSocketConnection) => {
    const { addNotification, setNotificationsDisabled } = notificationStore.getState();

    /**
     * Null for a key the hotel has no text for. The listeners that use it raise no bubble then,
     * rather than one reading its own key.
     */
    const localizeRaw = (key: string, replacements?: Record<string, string>) => {
        const state = systemStore.getState();

        return (state.localizations[key] === undefined) ? undefined : state.getLocalizationValue(key, key, replacements);
    };

    return subscribeAll(subscribe, [
        on(BadgeReceivedEventMessage, (data) => {
            const text = t('notification.new.badge', 'notification.new.badge', { badge_name: badgeName(data.badgeCode) });

            addNotification(text, 'badge_received', badgeImage(data.badgeCode), 'inventory/open/badges');
        }),

        on(PetLevelNotificationEventMessage, (data) => {
            const text = localizeRaw('notifications.text.petlevel', { pet_name: data.petName, level: String(data.level) });

            if (text) addNotification(text, 'petlevel', undefined, undefined, { pet: petImage(data.figureData) });
        }),

        on(PetReceivedMessage, (data) => {
            const text = localizeRaw(data.boughtAsGift ? 'notifications.text.petbought' : 'notifications.text.petreceived');

            if (text) addNotification(text, 'petlevel', undefined, undefined, { pet: petImage(data.pet.figureData) });
        }),

        on(ClubGiftSelectedEventMessage, (data) => {
            const [ product ] = data.products;

            if (!product) return;

            addNotification(t('notifications.text.club_gift.received', 'notifications.text.club_gift.received'), 'info', productImage(product.productType, product.spriteId, product.extraParam));
        }),

        // Every room entry, and a room's own connection, asks for the moderation disclaimer.
        on(RoomEntryInfoMessage, () => showModerationDisclaimer()),
        on(OpenConnectionMessage, () => showModerationDisclaimer()),

        on(RoomMessageNotificationMessage, (data) => {
            const text = localizeRaw('notifications.text.room.messages.posted', { room_name: data.roomName, messages_count: String(data.messageCount) });

            if (text) addNotification(text, 'roommessagesposted', 'if_icon_temp_png');
        }),

        on(ClaimProductResultMessage, (data) => {
            // The answer to a special items display's free claim (`ClaimProductComposer`).
            const { getLocalizationValue } = systemStore.getState();
            const claimName = getLocalizationValue(`claim_product.name.${data.claimId}`, data.claimId);

            addNotification(getLocalizationValue(`claim_product.result.${data.result}`, '', { claim_name: claimName }), 'info');
        }),

        on(PetRespectFailedMessage, (data) => {
            systemStore.getState().showAlert(t('error.title', 'error.title'), t('room.error.pets.respectfailed', 'room.error.pets.respectfailed', {
                required_age: String(data.requiredDays),
                avatar_age: String(data.avatarAgeInDays),
            }));
        }),

        // The server turning the bubbles off; `addNotification` drops them while it is set.
        on(InfoFeedEnableMessage, data => setNotificationsDisabled(!data.enabled)),

        on(HabboBroadcastMessage, (data) => {
            systemStore.getState().showSimpleAlert({
                caption: t('notifications.broadcast.title', 'notifications.broadcast.title'),
                message: data.messageText.replace(/\\r/g, '\n'),
                illustration: FRANK_NEUTRAL,
            });
        }),

        on(NotificationDialogMessage, (data) => {
            if (data.type !== 'cfh.created') {
                showNotification(data.type, data.parameters);

                return;
            }

            const linkUrl = data.parameters['linkUrl'];

            systemStore.getState().showSimpleAlert({
                caption: t('help.cfh.sent.title', 'help.cfh.sent.title'),
                message: (data.parameters['message'] ?? '').replace(/\\r/g, '\n'),
                ...((linkUrl !== undefined) && { linkTitle: t('help.main.faq.link.text', 'help.main.faq.link.text'), linkUrl }),
                illustration: FRANK_NEUTRAL,
            });
        }),
    ]);
};
