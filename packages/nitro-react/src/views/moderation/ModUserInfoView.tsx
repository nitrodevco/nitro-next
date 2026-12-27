import { useEffect, useState } from 'react';

import { requestModeratorUserInfo } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { moderationFrame, moderationWindowKey, useModerationActions, useModerationStore } from '#base/context/moderation';
import { TemplateWindow, useTemplate } from '#base/theme';

import { userInfoBindings, userInfoButtons } from './userInfoBindings';

/**
 * The user info window (`UserInfoFrameCtrl`), "Loading..." until the player's info arrives. Mod
 * action is off for "No identity". Opened from a call for help's evidence chatlog, it holds that
 * issue for its actions.
 */
export const ModUserInfoView = ({ userId, issueId }: { userId: number; issueId?: number }) => {
    const { send } = useWebSocketContext();
    const user = useModerationStore(x => x.userInfos[userId]);
    const { showWindow, closeWindow } = useModerationActions();
    const userInfoTemplate = useTemplate('habbo-moderation-com/user_info_xml');
    const key = moderationWindowKey({ kind: 'userInfo', userId });
    const [ frame ] = useState(() => moderationFrame(key, () => closeWindow({ kind: 'userInfo', userId })));

    useEffect(() => {
        requestModeratorUserInfo(send, userId);
    }, [ send, userId ]);

    // The frame's layout has no children of its own, so the `user_info` clone is its one child, laid
    // out in its content area.
    if (!userInfoTemplate) return null;

    return (
        <TemplateWindow
            id="habbo-moderation-com/user_info_frame_xml"
            frame={frame}
            bindings={{
                '': {
                    caption: 'User Info',
                    items: [ {
                        key: 'user_info',
                        from: userInfoTemplate,
                        bindings: {
                            ...userInfoBindings(user),
                            // Its tools open below it.
                            ...userInfoButtons(user, showWindow, key, true, issueId),
                        },
                    } ],
                },
            }}
        />
    );
};
