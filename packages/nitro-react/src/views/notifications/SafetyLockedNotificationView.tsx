import { useState } from 'react';

import { openSafetyLockUnlockPage } from '#base/commands';
import { useSingularNotificationStore } from '#base/context/singular-notifications';
import { Box, TemplateWindow } from '#base/theme';

const LINK_COLOR_NORMAL = 0xffffff;
const LINK_COLOR_HIGHLIGHT = 0xbae1f9;

/**
 * The toolbar notification shown while the account is safety locked and not yet unlocked
 * (`SafetyLockedNotification`). It has no priority, so it goes to the end of the extension column, 2
 * under whatever is above it. A click on the unlock link opens the unlock page and the notification
 * stays.
 */
export const SafetyLockedNotificationView = () => {
    const visible = useSingularNotificationStore(x => x.safetyLockedNotificationVisible);

    if (!visible) return null;

    return <SafetyLockedNotificationContent />;
};

const SafetyLockedNotificationContent = () => {
    const [ linkHover, setLinkHover ] = useState(false);

    return (
        <Box layout={{ marginTop: 2, flexShrink: 0 }}>
            <TemplateWindow
                id="habbo-notifications-com/safety_locked_notification_xml"
                bindings={{
                    unlock_link_region: {
                        onPointerTap: openSafetyLockUnlockPage,
                        onPointerOver: () => setLinkHover(true),
                        onPointerOut: () => setLinkHover(false),
                    },
                    unlock_link: { color: linkHover ? LINK_COLOR_HIGHLIGHT : LINK_COLOR_NORMAL },
                }}
            />
        </Box>
    );
};
