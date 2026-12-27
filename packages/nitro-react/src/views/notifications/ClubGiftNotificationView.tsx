import { useState } from 'react';

import { openClubGiftList } from '#base/commands';
import { useSingularNotificationActions, useSingularNotificationStore } from '#base/context/singular-notifications';
import { Box, TemplateWindow } from '#base/theme';

const LINK_COLOR_NORMAL = 0xffffff;
const LINK_COLOR_HIGHLIGHT = 0xbae1f9;

const ICON_STYLE_CLUB = '13';

/**
 * The club gift notification (`ClubGiftNotification`), docked at the end of the toolbar's extension
 * column. The catalogue button opens the `club_gifts` page and takes it down; "not now" takes it
 * down for the rest of the session.
 */
export const ClubGiftNotificationView = () => {
    const visible = useSingularNotificationStore(x => x.clubGiftNotificationVisible);

    if (!visible) return null;

    return <ClubGiftNotificationContent />;
};

const ClubGiftNotificationContent = () => {
    const { closeClubGiftNotification } = useSingularNotificationActions();
    const [ linkHover, setLinkHover ] = useState(false);

    return (
        <Box layout={{ marginTop: 2, flexShrink: 0 }}>
            <TemplateWindow
                id="habbo-notifications-com/club_gift_notification_xml"
                bindings={{
                    club_icon: { style: ICON_STYLE_CLUB },
                    open_catalog_button: { onPointerTap: openClubGiftList },
                    cancel_link_region: {
                        onPointerTap: () => closeClubGiftNotification(true),
                        onPointerOver: () => setLinkHover(true),
                        onPointerOut: () => setLinkHover(false),
                    },
                    cancel_link: { color: linkHover ? LINK_COLOR_HIGHLIGHT : LINK_COLOR_NORMAL },
                }}
            />
        </Box>
    );
};
