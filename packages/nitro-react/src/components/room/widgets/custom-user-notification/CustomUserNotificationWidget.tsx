import { useRoomCustomUserNotificationActions, useRoomStore } from '#base/context/room';
import { CustomUserNotificationView } from '#base/views/room-widgets/custom-user-notification/CustomUserNotificationView';

/** The window the last `CustomUserNotification` opened, if any. */
export const CustomUserNotificationWidget = () => {
    const type = useRoomStore(x => x.customUserNotification);
    const { closeCustomUserNotification } = useRoomCustomUserNotificationActions();

    if (!type) return null;

    return (
        <CustomUserNotificationView
            type={type}
            onClose={closeCustomUserNotification}
        />
    );
};
