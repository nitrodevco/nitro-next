import { RoomQueueWidget } from '#base/components';
import { useNavigatorStore } from '#base/context/navigator';
import { useNavigatorSearchCodeRequest, useNavigatorWindowPreferencesSync, useWindowVisibility } from '#base/hooks';
import { NavigatorEnforceCategoryView } from '#base/views/navigator/NavigatorEnforceCategoryView';
import { NavigatorRoomCreateView } from '#base/views/navigator/NavigatorRoomCreateView';
import { NavigatorRoomEntryDialogs } from '#base/views/navigator/NavigatorRoomEntryDialogs';
import { NavigatorRoomEventSettingsView } from '#base/views/navigator/NavigatorRoomEventSettingsView';
import { NavigatorRoomFilterView } from '#base/views/navigator/NavigatorRoomFilterView';
import { NavigatorView } from '#base/views/navigator/NavigatorView';
import { RaidProtectionSettingsView } from '#base/views/navigator/RaidProtectionSettingsView';

/**
 * The navigator's mount: the main window, the windows it owns that outlive it, and the window's link
 * and preferences hooks.
 */
export const NavigatorComponent = () => {
    const { isWindowVisible } = useWindowVisibility('navigator');
    const { isWindowVisible: isRoomCreateVisible } = useWindowVisibility('navigator_room_create');
    const roomEventSettingsVisible = useNavigatorStore(x => x.roomEventSettingsVisible);
    const enforcingCategory = useNavigatorStore(x => x.enforceCategorySelectionType !== undefined);
    const { isWindowVisible: isRoomFilterVisible } = useWindowVisibility('room_filter');
    // The room filter shows nothing outside a room.
    const inRoom = useNavigatorStore(x => !!x.enteredRoom);

    // A `navigator/tab/<name>` link travels as this window's parameter; act on it here.
    useNavigatorSearchCodeRequest();
    // The window's preferences keep being sent while it is hidden.
    useNavigatorWindowPreferencesSync();

    return (
        <>
            {isWindowVisible && <NavigatorView />}
            {/* Room creation is a window of its own: it stays when the navigator closes. */}
            {isRoomCreateVisible && <NavigatorRoomCreateView />}
            {/* The doorbell, password and cannot-connect popups outlive the navigator window. */}
            <NavigatorRoomEntryDialogs />
            {/* These are windows of their own too. */}
            {roomEventSettingsVisible && <NavigatorRoomEventSettingsView />}
            {enforcingCategory && <NavigatorEnforceCategoryView />}
            {/* Built once, so it keeps its place between shows; it draws only while shown. */}
            <RaidProtectionSettingsView />
            {isRoomFilterVisible && inRoom && <NavigatorRoomFilterView />}
            {/* The queue into a full room is up before the room exists, so it lives out here too. */}
            <RoomQueueWidget />
        </>
    );
};
