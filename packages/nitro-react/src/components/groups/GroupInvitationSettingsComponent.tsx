/** Mounts the window for who may invite the user to groups - build 140's `UnknownClass_c3b632`. */
import { closeGroupInvitationSettings, setGroupInvitationMode } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useGroupStore } from '#base/context/groups';
import { GroupInvitationSettingsView } from '#base/views/groups/GroupInvitationSettingsView';

export const GroupInvitationSettingsComponent = () => {
    const visible = useGroupStore(x => x.groupInvitationSettingsVisible);
    const mode = useGroupStore(x => x.groupInvitationMode);
    const isLoading = useGroupStore(x => x.isGroupInvitationModeLoading);
    const { send } = useWebSocketContext();

    if (!visible) return null;

    return (
        <GroupInvitationSettingsView
            mode={mode}
            isLoading={isLoading}
            onClose={closeGroupInvitationSettings}
            onMode={picked => setGroupInvitationMode(send, picked)}
        />
    );
};
