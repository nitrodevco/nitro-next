/**
 * Who may invite the user to groups - build 140's `UnknownClass_c3b632`, `group_invitation_settings`:
 * one dropmenu, disabled until the server has said and while a pick is on its way; a pick that does
 * not stand goes back.
 */
import { useState } from 'react';

import { GROUP_INVITATION_SETTINGS_FRAME_ID } from '#base/context/groups';
import { TemplateWindow, useTemplateFrame } from '#base/theme';

export interface GroupInvitationSettingsViewProps {
    /** `groups.settings.mode.<n>`; -1 until the server says. */
    mode: number;
    isLoading: boolean;
    onClose: () => void;
    onMode: (mode: number) => void;
}

const MODE_OPTIONS = [ '${groups.settings.mode.0}', '${groups.settings.mode.1}', '${groups.settings.mode.2}' ];

export const GroupInvitationSettingsView = ({ mode, isLoading, onClose, onMode }: GroupInvitationSettingsViewProps) => {
    const frame = useTemplateFrame({ id: GROUP_INVITATION_SETTINGS_FRAME_ID, centered: true, rememberPosition: false, onClose });
    // The dropmenu shows what was picked while the server is asked.
    const [ picked, setPicked ] = useState<number | undefined>(undefined);

    if ((picked !== undefined) && !isLoading) setPicked(undefined);

    return (
        <TemplateWindow
            id="habbo-groups-com/group_invitation_settings"
            frame={frame}
            bindings={{
                invitation_mode: {
                    options: MODE_OPTIONS,
                    selection: picked ?? mode,
                    disableSection: isLoading || (mode < 0),
                    onSelect: (option) => {
                        onMode(option);
                        setPicked(option);
                    },
                },
            }}
        />
    );
};
