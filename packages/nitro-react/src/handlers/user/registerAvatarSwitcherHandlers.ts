/** The avatar switcher's answers, and whether this account may open it. */
import { AvatarListMessage, AvatarManagementStateMessage, CheckUserNameResultMessage, CreateAvatarResultMessage, HotLooksMessage, SwitchAvatarResultMessage, UserObjectMessage } from '@nitrodevco/nitro-packets';

import { onAvatarCreated, onAvatarList, onAvatarNameChecked, onAvatarSwitched, onAvatarSwitcherHotLooks, onAvatarSwitcherState } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerAvatarSwitcherHandlers = ({ send, subscribe }: WebSocketConnection) => subscribeAll(subscribe, [
    // A server that names the avatar lets the account switch, unless it says otherwise after.
    on(UserObjectMessage, ({ userInfo }) => {
        if (userInfo.avatarId) onAvatarSwitcherState(send, userInfo.avatarId, true);
    }),

    on(AvatarManagementStateMessage, data => onAvatarSwitcherState(send, data.avatarId, data.available)),

    on(AvatarListMessage, data => onAvatarList(data)),

    on(CheckUserNameResultMessage, (data) => {
        if (!data.paidNameChange) onAvatarNameChecked(send, data.resultCode, data.name);
    }),

    on(HotLooksMessage, data => onAvatarSwitcherHotLooks(data.hotLooks)),

    on(CreateAvatarResultMessage, data => onAvatarCreated(send, data)),

    on(SwitchAvatarResultMessage, data => onAvatarSwitched(send, data)),
]);
