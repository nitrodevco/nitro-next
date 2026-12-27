/**
 * Mounts one message-of-the-day window for every one the store holds
 * (`registerSingularNotificationHandlers` opens them), and asks for the message of the day once at
 * start-up.
 */
import { GetMOTDComposer } from '@nitrodevco/nitro-packets';
import { useEffect } from 'react';

import { useWebSocketContext } from '#base/context/communication';
import { useSingularNotificationActions, useSingularNotificationStore } from '#base/context/singular-notifications';
import { MotdNotificationView } from '#base/views/notifications/MotdNotificationView';

export const MotdNotificationComponent = () => {
    const motdNotifications = useSingularNotificationStore(x => x.motdNotifications);
    const { closeMotdNotification } = useSingularNotificationActions();
    const { send } = useWebSocketContext();

    useEffect(() => {
        send(new GetMOTDComposer({}));
    }, []);

    return (
        <>
            {motdNotifications.map(notification => (
                <MotdNotificationView
                    key={notification.id}
                    id={notification.id}
                    messages={notification.messages}
                    onClose={() => closeMotdNotification(notification.id)}
                />
            ))}
        </>
    );
};
