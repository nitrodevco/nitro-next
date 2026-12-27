import { isNotificationEventLink, notificationEventLink, openClientLink } from '#base/commands';
import { useAlertIllustration } from '#base/context/client-modules';
import { useWebSocketContext } from '#base/context/communication';
import { NOTIFICATION_ASSETS, NotificationAssetName, NotificationPopupItem, useNotificationActions, useNotificationStore } from '#base/context/notifications';
import { useInterpolate } from '#base/context/system';
import { LayoutImage, ModalDialog, TemplateWindow, useTemplateFrame } from '#base/theme';
import { openHabboMainPage } from '#base/utils';

/**
 * Every open notification popup (`NotificationPopup`, `layout_notification_popup_xml`), each a modal
 * dialog.
 */
const TEMPLATE = 'habbo-notifications-com/layout_notification_popup_xml';

/** The frame's colour for `alertStyle` `critical`. */
const CRITICAL_COLOR = 0xffc42f3d;

/** A notifications library bitmap by name, else the url as it is. */
const illustrationSource = (image: string) => {
    const file = NOTIFICATION_ASSETS[image as NotificationAssetName];

    return file ? LayoutImage(`habbo-notifications-com/${file}`) : image;
};

export const NotificationPopupsView = () => {
    const popups = useNotificationStore(x => x.popups);

    return (
        <>
            {popups.map(popup => (
                <NotificationPopupView
                    key={popup.key}
                    popup={popup}
                />
            ))}
        </>
    );
};

/**
 * One popup: the title, illustration and message. An `event:` url shows the `action` button, which
 * follows the link in the client and closes the popup. Any other url shows the `link`, which opens
 * the page and leaves the popup up.
 */
const NotificationPopupView = ({ popup }: { popup: NotificationPopupItem }) => {
    const { removeNotificationPopup } = useNotificationActions();
    const { send } = useWebSocketContext();
    const interpolate = useInterpolate();
    const close = () => removeNotificationPopup(popup.key);
    const frame = useTemplateFrame({ id: `notification_popup_${popup.key}`, modal: true, rememberPosition: false, onClose: close });
    const hasLink = popup.linkUrl !== undefined;
    const isEventLink = isNotificationEventLink(popup.linkUrl);
    const linkTitle = interpolate(popup.linkTitle ?? popup.linkUrl ?? '');
    // A client module may give the popup another picture (`notifications.setIllustration`).
    const illustration = useAlertIllustration({ kind: 'popup', caption: interpolate(popup.title), message: interpolate(popup.message), illustration: illustrationSource(popup.image) });

    return (
        <ModalDialog>
            <TemplateWindow
                id={TEMPLATE}
                frame={frame}
                bindings={{
                    '': { caption: interpolate(popup.title), ...(popup.critical ? { color: CRITICAL_COLOR } : {}) },
                    illustration: { asset: illustration ?? '' },
                    message: { caption: interpolate(popup.message) },
                    action: {
                        visible: hasLink && isEventLink,
                        caption: linkTitle,
                        // Sends the link without its `event:` prefix, then closes.
                        onPointerTap: () => {
                            if (popup.linkUrl) openClientLink(send, notificationEventLink(popup.linkUrl));

                            close();
                        },
                    },
                    link: {
                        visible: hasLink && !isEventLink,
                        caption: linkTitle,
                        // The popup stays.
                        onPointerTap: () => {
                            openHabboMainPage(popup.linkUrl ?? '');
                        },
                    },
                }}
            />
        </ModalDialog>
    );
};
