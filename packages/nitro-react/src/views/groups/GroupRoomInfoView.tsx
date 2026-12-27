/**
 * The banner a group's base room shows (`group_room_info`), expanded or as its title bar alone.
 * Flash inserts it into the toolbar's extension column before the quest timer, quest tracker and
 * event card; here it is a child of that column.
 */
import { IHabboGroupDetails, isGuildJoiningAllowed, isGuildMembershipRequestAllowed } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { useGroupBadgeImageUrl } from '#base/context/system';
import { Box, TemplateWindow, TemplateWindows } from '#base/theme';

export interface GroupRoomInfoViewProps {
    details: IHabboGroupDetails;
    /** The whole card, or the title bar alone. */
    expanded: boolean;
    onToggle: () => void;
    onInfo: () => void;
    onJoin: () => void;
    onManage: () => void;
}

export const GroupRoomInfoView = ({ details, expanded, onToggle, onInfo, onJoin, onManage }: GroupRoomInfoViewProps) => {
    const groupBadgeUrl = useGroupBadgeImageUrl();

    // The join button is disabled once clicked, until new details come.
    const [ joinSentFor, setJoinSentFor ] = useState<IHabboGroupDetails | undefined>(undefined);

    if (joinSentFor && (joinSentFor !== details)) setJoinSentFor(undefined);

    /** The window is as tall as the background it shows. */
    const arrange = ({ find, root }: TemplateWindows) => {
        const background = find(expanded ? 'bg_expanded' : 'bg_contracted');

        if (background) root()?.setHeight(background.height);
    };

    return (
        // 2 below what is over it, `extension_grid`'s spacing.
        <Box layout={{ marginTop: 2, flexShrink: 0 }}>
            <TemplateWindow
                id="habbo-groups-com/group_room_info"
                arrange={arrange}
                bindings={{
                    bg_expanded: { visible: expanded },
                    bg_contracted: { visible: !expanded },
                    title_region: { onPointerTap: onToggle },
                    info_region: { visible: expanded, onPointerTap: onInfo },
                    group_name_txt: { visible: expanded, caption: details.groupName },
                    group_logo: { visible: expanded, asset: details.badgeCode ? groupBadgeUrl(details.badgeCode) : undefined },
                    join_button: {
                        visible: expanded && isGuildJoiningAllowed(details),
                        disabled: joinSentFor === details,
                        onPointerTap: () => {
                            setJoinSentFor(details);
                            onJoin();
                        },
                    },
                    request_membership_button: { visible: expanded && isGuildMembershipRequestAllowed(details), onPointerTap: onJoin },
                    manage_button: { visible: expanded && details.isOwner, onPointerTap: onManage },
                }}
            />
        </Box>
    );
};
