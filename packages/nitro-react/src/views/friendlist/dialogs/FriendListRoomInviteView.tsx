import { useState } from 'react';

import { sendRoomInvite } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useFriendsStore } from '#base/context/friend';
import { useIsWindowVisible, useWindowActions } from '#base/context/system';
import { TemplateWindow, useTemplateFrame } from '#base/theme';

import { friendListAlertPosition } from './friendListAlertPosition';

/** The alert frame's width. */
const ALERT_WIDTH = 211;
const ALERT_HEIGHT = 175;

const TEMPLATE = 'habbo-friend-list-com/room_invite_confirm_xml';

/** The message is cut at this many characters. */
const MESSAGE_MAX_LENGTH = 120;

/**
 * The alert that invites the selected friends to the room (`RoomInviteView`). `ok` drops it whether
 * or not the message went: an empty message only answers with its alert.
 */
const FriendListRoomInvite = () => {
    const { toggleWindow } = useWindowActions();
    const { send } = useWebSocketContext();
    const selectedFriendIds = useFriendsStore(x => x.selectedFriendIds);
    const [ message, setMessage ] = useState('');

    const close = () => toggleWindow('friendlist_invite');
    const windowRect = useFriendsStore(x => x.windowRect);
    const frame = useTemplateFrame({ id: 'friendlist-room-invite', defaultPosition: friendListAlertPosition(windowRect, ALERT_WIDTH, ALERT_HEIGHT), rememberPosition: false, onClose: close });

    const sendMessage = () => {
        if (sendRoomInvite(send, selectedFriendIds, message)) close();
    };

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            parameters={{ 'friendlist.invite.summary': { count: selectedFriendIds.length.toString() } }}
            bindings={{
                message_input: {
                    caption: message,
                    maxChars: MESSAGE_MAX_LENGTH,
                    onChange: setMessage,
                    onEnter: sendMessage,
                },
                cancel: { onPointerTap: close },
                ok: {
                    onPointerTap: () => {
                        sendRoomInvite(send, selectedFriendIds, message);
                        close();
                    },
                },
            }}
        />
    );
};

export const FriendListRoomInviteView = () => {
    const isVisible = useIsWindowVisible('friendlist_invite');

    if (!isVisible) return null;

    return <FriendListRoomInvite />;
};
