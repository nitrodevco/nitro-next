/**
 * Somebody in the room asking to be friends (`FriendRequestDialog`, `instant_friend_request`): a
 * bubble over their head, which the widget places. Closing it leaves the request in the friend list
 * to answer later.
 *
 * Not ported: the profile region's `toolTipDelay` of 100, and dragging the bubble (in Flash a drag
 * only held it while pressed, as it went back over the avatar).
 */
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { TemplateWindow } from '#base/theme';

export interface RoomFriendRequestViewProps {
    requesterName: string;
    onAccept: () => void;
    onDecline: () => void;
    /** Neither yes nor no: the bubble goes, the request stays in the friend list. */
    onIgnore: () => void;
    onOpenProfile: () => void;
}

const FRIEND_REQUEST_TEMPLATE = 'habbo-room-ui-com/instant_friend_request';

/** The icon's style off and under the pointer. */
const ICON_STYLE = '21';
const ICON_STYLE_HOVER = '22';

export const RoomFriendRequestView = ({ requesterName, onAccept, onDecline, onIgnore, onOpenProfile }: RoomFriendRequestViewProps) => {
    const t = useTranslation();
    const [ nameHovered, setNameHovered ] = useState(false);
    const [ iconHovered, setIconHovered ] = useState(false);

    return (
        <TemplateWindow
            id={FRIEND_REQUEST_TEMPLATE}
            bindings={{
                profile_region: {
                    tooltip: t('infostand.profile.link.tooltip', ''),
                    onPointerTap: onOpenProfile,
                    onPointerOver: () => setNameHovered(true),
                    onPointerOut: () => setNameHovered(false),
                },
                text: { caption: t('widget.friendrequest.from', '', { username: requesterName }), underline: nameHovered },
                profile_icon: {
                    style: iconHovered ? ICON_STYLE_HOVER : ICON_STYLE,
                    onPointerTap: onOpenProfile,
                    onPointerOver: () => setIconHovered(true),
                    onPointerOut: () => setIconHovered(false),
                },
                accept_button: { onPointerTap: onAccept },
                decline_button: { onPointerTap: onDecline },
                close_button: { onPointerTap: onIgnore },
            }}
        />
    );
};
