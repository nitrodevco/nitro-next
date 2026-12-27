import { BlockListInitComposer, BlockListMessage, BlockUserUpdateMessage, GetIgnoredUsersComposer, HabboGroupBadgesMessage, IgnoredUsersMessage, IgnoreResultMessage, UserObjectMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { userStore } from '#base/context/user';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * Who is ignored and blocked, which the avatar menu consults, and the group badges seen so far. Both
 * lists are asked for once the user is known and kept current from the server's answers to every
 * ignore and block.
 *
 * A group's details are cached in `groupStore` by `registerGroupHandlers`.
 */
export const registerUserSocialHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { setIgnoredUsers, applyIgnoreResult, setBlockedUsers, applyBlockUpdate, mergeGroupBadges } = userStore.getState();

    return subscribeAll(subscribe, [
        on(UserObjectMessage, () => {
            send(new GetIgnoredUsersComposer({}));
            send(new BlockListInitComposer({}));
        }),

        on(IgnoredUsersMessage, data => setIgnoredUsers(data.userIds)),

        on(IgnoreResultMessage, data => applyIgnoreResult(data.result, data.userId)),

        on(BlockListMessage, data => setBlockedUsers(data.userIds)),

        on(BlockUserUpdateMessage, data => applyBlockUpdate(data.result, data.userId)),

        on(HabboGroupBadgesMessage, data => mergeGroupBadges(data.badges)),
    ]);
};
